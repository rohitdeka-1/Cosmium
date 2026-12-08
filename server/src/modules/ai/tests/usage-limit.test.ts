import assert from "node:assert/strict";
import { test } from "node:test";
import dotenv from "dotenv";

const databaseName = process.env.COSMIUM_AI_TEST_DB;

test("AI usage limits are atomic across concurrent requests and expire", { skip: !databaseName }, async () => {
  dotenv.config();
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = `/${databaseName}`;
  process.env.DATABASE_URL = url.toString();
  const { default: prisma } = await import("../../../config/database.ts");
  const { consumeAiUsage, AiUsageLimitError } = await import("../services/ai-usage-limit.ts");
  const user = await prisma.user.create({ data: { name: "Limit Test", email: `limit-${crypto.randomUUID()}@example.test`, passwordHash: "unused" } });
  try {
    const results = await Promise.allSettled(Array.from({ length: 25 }, () => consumeAiUsage(user.id, "project_creation")));
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 20);
    assert.ok(results.filter((result) => result.status === "rejected").every((result) => result.status === "rejected" && result.reason instanceof AiUsageLimitError));
    await consumeAiUsage(user.id, "clarification");
    await prisma.$executeRaw`UPDATE "ai_usage_limits" SET "windowStart" = NOW() - INTERVAL '25 hours' WHERE "userId" = ${user.id}`;
    await consumeAiUsage(user.id, "project_creation");
  } finally {
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.$disconnect();
  }
});
