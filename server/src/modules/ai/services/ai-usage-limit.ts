import prisma from "../../../config/database.ts";

// These free operations have a separate account-wide budget, shared by all API instances.
const DAILY_LIMITS = { project_creation: 20, clarification: 20 } as const;
type LimitedAction = keyof typeof DAILY_LIMITS;

export class AiUsageLimitError extends Error {
  constructor(action: LimitedAction) {
    super(action === "clarification"
      ? "Daily limit reached for preparing questions. Please try again later."
      : "Daily limit reached for creating learning projects. Please try again later.");
  }
}

export async function consumeAiUsage(userId: string, action: LimitedAction): Promise<void> {
  const limit = DAILY_LIMITS[action];
  // The conditional upsert serializes competing requests for the same user/action.
  const rows = await prisma.$queryRaw<Array<{ count: number }>>`
    INSERT INTO "ai_usage_limits" ("userId", "action", "count", "windowStart")
    VALUES (${userId}, ${action}, 1, NOW())
    ON CONFLICT ("userId", "action") DO UPDATE SET
      "count" = CASE WHEN "ai_usage_limits"."windowStart" <= NOW() - INTERVAL '24 hours'
        THEN 1 ELSE "ai_usage_limits"."count" + 1 END,
      "windowStart" = CASE WHEN "ai_usage_limits"."windowStart" <= NOW() - INTERVAL '24 hours'
        THEN NOW() ELSE "ai_usage_limits"."windowStart" END
    WHERE "ai_usage_limits"."windowStart" <= NOW() - INTERVAL '24 hours'
       OR "ai_usage_limits"."count" < ${limit}
    RETURNING "count"
  `;
  if (!rows.length) throw new AiUsageLimitError(action);
}
