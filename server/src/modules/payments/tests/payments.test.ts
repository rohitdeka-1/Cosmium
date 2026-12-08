import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import dotenv from "dotenv";

const databaseName = process.env.COSMIUM_PAYMENT_TEST_DB;

test("payment verification and credit accounting", { skip: !databaseName }, async () => {
  dotenv.config();
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = `/${databaseName}`;
  process.env.DATABASE_URL = url.toString();
  process.env.CASHFREE_APP_ID = "test-app";
  process.env.CASHFREE_SECRET_KEY = "test-secret";
  process.env.CASHFREE_ENV = "sandbox";

  const { default: prisma } = await import("../../../config/database.ts");
  const { createCashfreeOrder, verifyCashfreeOrder, handleCashfreeWebhook } = await import("../services/payments.service.ts");
  const { consumeCredits, refreshMonthlyCreditsIfDue } = await import("../../credits/services/credits.service.ts");
  const originalFetch = globalThis.fetch;
  const user = await prisma.user.create({ data: { name: "Payment Test", email: `payment-${Date.now()}@example.test`, passwordHash: "unused", creditsBalance: 0 } });
  const orderId = `test_${user.id.replaceAll("-", "")}`;

  try {
    const billing = { customerName: "Payment Test", customerPhone: "9876543210", billingAddress: "123 Example Street, India" };
    let sentCustomer: Record<string, string> | undefined;
    globalThis.fetch = async (_url, options) => {
      sentCustomer = JSON.parse(String(options?.body)).customer_details;
      return Response.json({ payment_session_id: "test-session", cf_order_id: "test-cf-order" });
    };
    const created = await createCashfreeOrder(user.id, "LEARNER", billing);
    assert.equal(sentCustomer?.customer_phone, billing.customerPhone);
    assert.equal(sentCustomer?.customer_name, billing.customerName);
    const saved = await prisma.paymentOrder.findUniqueOrThrow({ where: { orderId: created.orderId } });
    assert.equal(saved.billingAddress, billing.billingAddress);
    assert.equal(saved.customerPhone, billing.customerPhone);
    globalThis.fetch = async () => Response.json({ message: "Authentication Failed" }, { status: 401 });
    await assert.rejects(createCashfreeOrder(user.id, "LEARNER", billing), /payment provider could not authenticate/i);
    await prisma.paymentOrder.create({ data: { orderId, userId: user.id, planTier: "LEARNER", amountInr: 149, creditsAmount: 500 } });
    const webhook = (type: string, paymentStatus: string) => {
      const raw = JSON.stringify({ type, data: { order: { order_id: orderId }, payment: { payment_status: paymentStatus, cf_payment_id: "attempt-1" } } });
      const timestamp = "1234567890";
      const signature = createHmac("sha256", "test-secret").update(timestamp + raw).digest("base64");
      return { raw, timestamp, signature };
    };
    const failure = webhook("PAYMENT_FAILED_WEBHOOK", "FAILED");
    await handleCashfreeWebhook(failure.raw, failure.timestamp, failure.signature);
    assert.equal((await prisma.paymentOrder.findUniqueOrThrow({ where: { orderId } })).status, "PENDING");
    await assert.rejects(handleCashfreeWebhook(failure.raw, failure.timestamp, "invalid"));
    globalThis.fetch = async () => Response.json({ order_id: orderId, order_status: "PAID", order_amount: 1, order_currency: "INR" });
    await assert.rejects(verifyCashfreeOrder(orderId, user.id), /mismatch/i);
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).creditsBalance, 0);
    // Orders marked failed by an older version can still be fulfilled after a verified success.
    await prisma.paymentOrder.update({ where: { orderId }, data: { status: "FAILED" } });
    globalThis.fetch = async () => Response.json({ order_id: orderId, order_status: "PAID", order_amount: 149, order_currency: "INR", cf_order_id: "cf-order" });
    const success = webhook("PAYMENT_SUCCESS_WEBHOOK", "SUCCESS");
    await Promise.all([handleCashfreeWebhook(success.raw, success.timestamp, success.signature), verifyCashfreeOrder(orderId, user.id)]);
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).creditsBalance, 500);
    assert.equal(await prisma.creditTransaction.count({ where: { userId: user.id, reason: "PAYMENT_CASHFREE_LEARNER" } }), 1);
    await assert.rejects(verifyCashfreeOrder(orderId, "another-user"));

    await prisma.user.update({ where: { id: user.id }, data: { creditsBalance: 10, creditsResetAt: new Date(0) } });
    await Promise.all([refreshMonthlyCreditsIfDue(user.id), refreshMonthlyCreditsIfDue(user.id)]);
    const expired = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.equal(expired.plan, "FREE");
    assert.equal(expired.creditsBalance, 10);
    const debits = await Promise.allSettled([consumeCredits(user.id, 8, "TEST"), consumeCredits(user.id, 8, "TEST")]);
    assert.equal(debits.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).creditsBalance, 2);
    const deductions = await prisma.creditTransaction.findMany({ where: { userId: user.id, reason: "TEST" } });
    assert.equal(deductions.reduce((sum, entry) => sum + entry.amount, 0), -8);
  } finally {
    globalThis.fetch = originalFetch;
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});
