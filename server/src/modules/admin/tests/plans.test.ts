import { test } from "node:test";
import assert from "node:assert/strict";
import {
  planTierParamSchema,
  updateSubscriptionPlanSchema,
} from "../schemas/admin.schema.ts";

test("plan updates validate supported tiers, allowances and features", () => {
  assert.equal(
    planTierParamSchema.safeParse({ tier: "LEARNER" }).success,
    true,
  );
  assert.equal(
    planTierParamSchema.safeParse({ tier: "UNKNOWN" }).success,
    false,
  );
  assert.equal(
    updateSubscriptionPlanSchema.safeParse({
      creditsAllowance: 500,
      features: ["Guided learning"],
    }).success,
    true,
  );
  assert.equal(
    updateSubscriptionPlanSchema.safeParse({ creditsAllowance: -1 }).success,
    false,
  );
  assert.equal(
    updateSubscriptionPlanSchema.safeParse({ priceInr: 2147483648 }).success,
    false,
  );
  assert.equal(
    updateSubscriptionPlanSchema.safeParse({ features: [] }).success,
    false,
  );
});
