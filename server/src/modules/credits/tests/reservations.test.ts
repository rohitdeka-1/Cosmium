import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL ||= "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET ||= "test-secret";
process.env.REFRESH_TOKEN_SECRET ||= "test-refresh-secret";

const { default: prisma } = await import("../../../config/database.ts");
const { withReservedCredits, InsufficientCreditsError } = await import("../services/credits.service.ts");

test("concurrent paid requests cannot both spend the same credits, and failures refund", async () => {
  let balance = 10;
  const ledger: Array<{ amount: number; reason: string }> = [];
  const user = {
    updateMany: async (args: any) => {
      if (!args.where.creditsBalance) return { count: 0 }; // plan expiry check
      const amount = args.data.creditsBalance.decrement as number;
      if (balance < args.where.creditsBalance.gte) return { count: 0 };
      balance -= amount;
      return { count: 1 };
    },
    findUniqueOrThrow: async () => ({ creditsBalance: balance }),
    update: async (args: any) => {
      balance += args.data.creditsBalance.increment;
      return { creditsBalance: balance };
    },
  };
  const tx = { user, creditTransaction: { create: async ({ data }: any) => { ledger.push(data); } } };
  const oldUserUpdateMany = prisma.user.updateMany;
  const oldTransaction = prisma.$transaction;
  (prisma.user as any).updateMany = user.updateMany;
  (prisma as any).$transaction = async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx);
  try {
    let calls = 0;
    const results = await Promise.allSettled([
      withReservedCredits("user", 10, "MENTOR_QUESTION", "project", async () => { calls++; return "ok"; }),
      withReservedCredits("user", 10, "MENTOR_QUESTION", "project", async () => { calls++; return "ok"; }),
    ]);
    assert.equal(calls, 1);
    assert.equal(balance, 0);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    const failure = results.find((r) => r.status === "rejected");
    assert.ok(failure?.status === "rejected" && failure.reason instanceof InsufficientCreditsError);
    assert.deepEqual(ledger.map((entry) => entry.amount), [-10]);

    balance = 10;
    await assert.rejects(withReservedCredits("user", 10, "MENTOR_QUESTION", "project", async () => { throw new Error("AI failed"); }), /AI failed/);
    assert.equal(balance, 10);
    assert.deepEqual(ledger.slice(-2).map((entry) => [entry.reason, entry.amount]), [["MENTOR_QUESTION", -10], ["MENTOR_QUESTION_REFUND", 10]]);
  } finally {
    (prisma.user as any).updateMany = oldUserUpdateMany;
    (prisma as any).$transaction = oldTransaction;
    await prisma.$disconnect();
  }
});
