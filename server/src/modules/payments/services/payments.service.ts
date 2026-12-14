import crypto from "node:crypto";
import prisma from "../../../config/database.ts";
import envConfig from "../../../config/envConfig.ts";
import { PaymentStatus, PlanTier } from "../../../generated/prisma/enums.ts";
import { nextResetDate } from "../../credits/services/credits.service.ts";
import { ensureDefaultPlans } from "../../credits/services/plans.service.ts";
import type { z } from "zod";
import type { createOrderSchema } from "../schemas/payments.schema.ts";

export class PaymentError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const isCashfreeConfigured = (): boolean =>
  Boolean(envConfig.CASHFREE_APP_ID && envConfig.CASHFREE_SECRET_KEY);

const getCashfreeBaseUrl = (): string =>
  envConfig.CASHFREE_ENV === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";

const getCashfreeHeaders = (): Record<string, string> => {
  if (!envConfig.CASHFREE_APP_ID || !envConfig.CASHFREE_SECRET_KEY) {
    throw new PaymentError("Payment gateway is not configured yet.", 503);
  }
  return {
    "Content-Type": "application/json",
    "x-api-version": envConfig.CASHFREE_API_VERSION,
    "x-client-id": envConfig.CASHFREE_APP_ID,
    "x-client-secret": envConfig.CASHFREE_SECRET_KEY,
  };
};

function cashfreeRequestError(response: Response, message?: string): PaymentError {
  if (response.status === 401 || response.status === 403) {
    console.error(`Cashfree authentication failed in ${envConfig.CASHFREE_ENV} mode. Check the configured merchant credentials and environment.`);
    return new PaymentError("The payment provider could not authenticate the merchant account. Checkout is temporarily unavailable; please contact support.", 503);
  }
  return new PaymentError(message || "The payment provider could not process the request.", 502);
}

interface CashfreeOrderResponse {
  cf_order_id?: string | number;
  order_id?: string;
  order_status?: string;
  order_amount?: number;
  order_currency?: string;
  payment_session_id?: string;
  message?: string;
}

const fetchCashfreeOrder = async (
  orderId: string
): Promise<CashfreeOrderResponse> => {
  const response = await fetch(
    `${getCashfreeBaseUrl()}/orders/${encodeURIComponent(orderId)}`,
    {
      method: "GET",
      headers: getCashfreeHeaders(),
      signal: AbortSignal.timeout(15_000),
    }
  );
  const data = (await response.json()) as CashfreeOrderResponse;
  if (!response.ok) {
    throw cashfreeRequestError(response, data.message);
  }
  return data;
};

const PLAN_RANK: Record<PlanTier, number> = {
  FREE: 0,
  LEARNER: 1,
  SCHOLAR: 2,
  MASTER: 3,
};

export const createCashfreeOrder = async (
  userId: string,
  planTier: PlanTier,
  billing: Omit<z.infer<typeof createOrderSchema>, "planTier">
) => {
  if (!isCashfreeConfigured()) {
    throw new PaymentError("Payment gateway is not configured yet.", 503);
  }

  await ensureDefaultPlans();

  const [user, plan] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, plan: true, isBanned: true },
    }),
    prisma.subscriptionPlan.findUnique({
      where: { tier: planTier },
    }),
  ]);

  if (!user) {
    throw new PaymentError("User not found.", 404);
  }
  if (user.isBanned) {
    throw new PaymentError("Banned accounts cannot purchase plans.", 403);
  }
  if (!plan || !plan.isActive || plan.priceInr <= 0) {
    throw new PaymentError("Selected plan is not available for purchase.", 400);
  }
  if (PLAN_RANK[planTier] <= PLAN_RANK[user.plan]) {
    throw new PaymentError(
      user.plan === planTier
        ? `You are already on the ${plan.name} plan.`
        : `You are already on a higher plan (${user.plan}).`,
      400,
    );
  }

  const orderId = `cosmium_${crypto.randomUUID().replaceAll("-", "")}`;
  const primaryOrigin =
    envConfig.CORS_ORIGIN.split(",")[0]?.trim() || "http://localhost:5173";
  const returnUrl = `${primaryOrigin}/workspace?paymentOrderId=${encodeURIComponent(orderId)}`;

  // Record the order before contacting Cashfree so webhooks can always find it.
  await prisma.paymentOrder.create({
    data: {
      orderId, userId: user.id, planTier: plan.tier,
      amountInr: plan.priceInr, creditsAmount: plan.creditsAllowance,
      customerName: billing.customerName, customerPhone: billing.customerPhone,
      billingAddress: billing.billingAddress,
      status: PaymentStatus.PENDING,
    },
  });

  const response = await fetch(`${getCashfreeBaseUrl()}/orders`, {
    method: "POST",
    headers: getCashfreeHeaders(),
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      order_id: orderId,
      order_amount: plan.priceInr,
      order_currency: "INR",
      customer_details: {
        customer_id: user.id,
        customer_name: billing.customerName,
        customer_email: user.email,
        customer_phone: billing.customerPhone,
      },
      order_meta: {
        return_url: returnUrl,
      },
      order_note: `Cosmium ${plan.name} plan (${plan.creditsAllowance} credits)`,
    }),
  });

  const cfData = (await response.json()) as CashfreeOrderResponse;
  if (!response.ok || !cfData.payment_session_id) {
    throw cashfreeRequestError(response, cfData.message);
  }

  await prisma.paymentOrder.update({
    where: { orderId },
    data: {
      paymentSessionId: cfData.payment_session_id,
      cfOrderId: cfData.cf_order_id ? String(cfData.cf_order_id) : null,
    },
  });

  return {
    orderId,
    paymentSessionId: cfData.payment_session_id,
    mode: envConfig.CASHFREE_ENV,
    amountInr: plan.priceInr,
    creditsAmount: plan.creditsAllowance,
    planTier: plan.tier,
  };
};

export const fulfillPaidOrder = async (
  orderId: string,
  cfPaymentId?: string,
  cfOrderId?: string
) => {
  return prisma.$transaction(async (tx) => {
    const order = await tx.paymentOrder.findUnique({
      where: { orderId },
    });
    if (!order) {
      throw new PaymentError("Payment order not found.", 404);
    }

    // Atomic conditional update guarantees idempotency if webhook and return URL race.
    const claimed = await tx.paymentOrder.updateMany({
      where: {
        orderId,
        status: { not: PaymentStatus.PAID },
      },
      data: {
        status: PaymentStatus.PAID,
        creditedAt: new Date(),
        ...(cfPaymentId ? { cfPaymentId } : {}),
        ...(cfOrderId ? { cfOrderId } : {}),
      },
    });

    if (claimed.count === 0) {
      const current = await tx.paymentOrder.findUniqueOrThrow({ where: { orderId } });
      return {
        alreadyProcessed: true,
        status: current.status,
        planTier: order.planTier,
        creditsAdded: order.creditsAmount,
      };
    }

    const updatedUser = await tx.user.update({
      where: { id: order.userId },
      data: {
        plan: order.planTier,
        creditsBalance: { increment: order.creditsAmount },
        creditsResetAt: nextResetDate(),
      },
      select: { id: true, plan: true, creditsBalance: true },
    });

    await tx.creditTransaction.create({
      data: {
        userId: order.userId,
        amount: order.creditsAmount,
        balanceAfter: updatedUser.creditsBalance,
        reason: `PAYMENT_CASHFREE_${order.planTier}`,
      },
    });

    return {
      alreadyProcessed: false,
      status: PaymentStatus.PAID,
      planTier: order.planTier,
      creditsAdded: order.creditsAmount,
      creditsBalance: updatedUser.creditsBalance,
    };
  });
};

export const verifyCashfreeOrder = async (orderId: string, userId: string) => {
  const order = await prisma.paymentOrder.findUnique({
    where: { orderId },
  });
  if (!order) {
    throw new PaymentError("Payment order not found.", 404);
  }
  if (order.userId !== userId) {
    throw new PaymentError("Forbidden: Order does not belong to you.", 403);
  }

  if (order.status === PaymentStatus.PAID) {
    return {
      status: PaymentStatus.PAID,
      planTier: order.planTier,
      creditsAdded: order.creditsAmount,
      alreadyProcessed: true,
    };
  }

  const cfOrder = await fetchCashfreeOrder(orderId);

  if (cfOrder.order_id !== orderId) {
    throw new PaymentError("Cashfree order ID mismatch.", 400);
  }
  if (cfOrder.order_status === "PAID") {
    if (
      Number(cfOrder.order_amount) !== order.amountInr ||
      cfOrder.order_currency !== "INR"
    ) {
      throw new PaymentError(
        "Order amount or currency mismatch detected.",
        400
      );
    }

    return fulfillPaidOrder(
      orderId,
      undefined,
      cfOrder.cf_order_id ? String(cfOrder.cf_order_id) : undefined
    );
  }

  if (cfOrder.order_status === "EXPIRED") {
    await prisma.paymentOrder.updateMany({
      where: { orderId, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.EXPIRED },
    });
    return { status: PaymentStatus.EXPIRED, planTier: order.planTier };
  }

  return {
    status:
      cfOrder.order_status === "ACTIVE"
        ? PaymentStatus.PENDING
        : PaymentStatus.FAILED,
    planTier: order.planTier,
  };
};

export const verifyWebhookSignature = (
  rawBody: string,
  timestamp: string,
  signature: string
): boolean => {
  if (!envConfig.CASHFREE_SECRET_KEY) return false;
  const computed = crypto
    .createHmac("sha256", envConfig.CASHFREE_SECRET_KEY)
    .update(`${timestamp}${rawBody}`)
    .digest("base64");

  const expectedBuf = Buffer.from(computed, "utf8");
  const actualBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

interface CashfreeWebhookPayload {
  type?: string;
  data?: {
    order?: {
      order_id?: string;
      order_amount?: number;
      order_currency?: string;
    };
    payment?: {
      cf_payment_id?: string | number;
      payment_status?: string;
    };
  };
}

export const handleCashfreeWebhook = async (
  rawBody: string,
  timestamp?: string,
  signature?: string
) => {
  if (!isCashfreeConfigured()) {
    throw new PaymentError("Payment gateway is not configured.", 503);
  }
  if (!timestamp || !signature || !rawBody) {
    throw new PaymentError("Missing webhook signature headers.", 400);
  }
  if (!verifyWebhookSignature(rawBody, timestamp, signature)) {
    throw new PaymentError("Invalid webhook signature.", 401);
  }

  let payload: CashfreeWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as CashfreeWebhookPayload;
  } catch {
    throw new PaymentError("Invalid webhook payload.", 400);
  }
  const orderId = payload.data?.order?.order_id;
  if (!orderId) {
    return { ignored: true };
  }

  const order = await prisma.paymentOrder.findUnique({ where: { orderId } });
  if (!order) {
    throw new PaymentError("Payment order not found; retry webhook.", 503);
  }

  if (
    payload.type === "PAYMENT_SUCCESS_WEBHOOK" &&
    payload.data?.payment?.payment_status === "SUCCESS"
  ) {
    // Double-check against Cashfree Orders API before granting credits.
    const cfOrder = await fetchCashfreeOrder(orderId);
    if (
      cfOrder.order_id !== orderId ||
      cfOrder.order_status !== "PAID" ||
      Number(cfOrder.order_amount) !== order.amountInr ||
      cfOrder.order_currency !== "INR"
    ) {
      throw new PaymentError("Cashfree order verification mismatch.", 400);
    }

    const cfPaymentId = payload.data.payment.cf_payment_id
      ? String(payload.data.payment.cf_payment_id)
      : undefined;
    const cfOrderId = cfOrder.cf_order_id
      ? String(cfOrder.cf_order_id)
      : undefined;

    return fulfillPaidOrder(orderId, cfPaymentId, cfOrderId);
  }

  // A failed attempt is not a failed order: Cashfree allows another attempt.

  return { ok: true };
};
