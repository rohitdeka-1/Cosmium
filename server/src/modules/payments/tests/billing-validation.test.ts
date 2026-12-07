import { test } from "node:test";
import assert from "node:assert/strict";
import { createOrderSchema } from "../schemas/payments.schema.ts";

test("checkout requires valid billing details and trims them", () => {
  const details = { planTier: "LEARNER", customerName: "  Asha Singh  ", customerPhone: " 9876543210 ", billingAddress: "  123 Main Street, Delhi  " };
  const parsed = createOrderSchema.parse(details);
  assert.equal(parsed.customerName, "Asha Singh");
  assert.equal(parsed.customerPhone, "9876543210");
  assert.equal(parsed.billingAddress, "123 Main Street, Delhi");
  assert.equal(createOrderSchema.safeParse({ ...details, customerPhone: "123" }).success, false);
  assert.equal(createOrderSchema.safeParse({ ...details, customerPhone: undefined }).success, false);
  assert.equal(createOrderSchema.safeParse({ ...details, billingAddress: " " }).success, false);
  assert.equal(createOrderSchema.safeParse({ ...details, customerName: " " }).success, false);
});
