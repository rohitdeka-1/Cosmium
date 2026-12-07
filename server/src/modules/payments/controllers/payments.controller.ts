import type { Request, Response } from "express";
import type { PlanTier } from "../../../generated/prisma/enums.ts";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import {
  createOrderSchema,
  verifyOrderSchema,
} from "../schemas/payments.schema.ts";
import {
  createCashfreeOrder,
  handleCashfreeWebhook,
  PaymentError,
  verifyCashfreeOrder,
} from "../services/payments.service.ts";

export interface RawBodyRequest extends Request {
  rawBody?: string;
}

export const createOrder = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const data = await createCashfreeOrder(
      req.user!.userId,
      parsed.data.planTier as PlanTier,
      {
        customerName: parsed.data.customerName,
        customerPhone: parsed.data.customerPhone,
        billingAddress: parsed.data.billingAddress,
      }
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    if (err instanceof PaymentError) {
      res.status(err.status).json({ success: false, message: err.message });
      return;
    }
    console.error("Failed to create payment order", err);
    res.status(500).json({ success: false, message: "Failed to create payment order" });
  }
};

export const verifyOrder = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  const parsed = verifyOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const data = await verifyCashfreeOrder(
      parsed.data.orderId,
      req.user!.userId
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    if (err instanceof PaymentError) {
      res.status(err.status).json({ success: false, message: err.message });
      return;
    }
    console.error("Failed to verify payment order", err);
    res.status(500).json({ success: false, message: "Failed to verify payment order" });
  }
};

export const webhook = async (
  req: RawBodyRequest,
  res: Response
): Promise<void> => {
  const signature = req.headers["x-webhook-signature"] as string | undefined;
  const timestamp = req.headers["x-webhook-timestamp"] as string | undefined;
  const rawBody = req.rawBody ?? "";

  try {
    const result = await handleCashfreeWebhook(rawBody, timestamp, signature);
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    if (err instanceof PaymentError) {
      res.status(err.status).json({ success: false, message: err.message });
      return;
    }
    console.error("Webhook processing failed", err);
    res.status(500).json({ success: false, message: "Webhook processing failed" });
  }
};
