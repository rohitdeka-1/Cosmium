import prisma from "../../../config/database.ts";
import { PlanTier } from "../../../generated/prisma/enums.ts";

export const TUTORIAL_SETUP_COST = 100;
export const MENTOR_QUESTION_COST = 10;

export const PLAN_ALLOWANCES: Record<PlanTier, number> = {
  [PlanTier.FREE]: 200,
  [PlanTier.LEARNER]: 500,
  [PlanTier.SCHOLAR]: 1200,
  [PlanTier.MASTER]: 2600,
};

export class InsufficientCreditsError extends Error {
  required: number;
  constructor(required: number, message?: string) {
    super(message ?? `Insufficient credits. This action requires ${required} credits.`);
    this.required = required;
  }
}

export const consumeCredits = async (
  userId: string,
  amount: number,
  reason: string,
  projectId?: string
): Promise<number> => {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.updateMany({
      where: {
        id: userId,
        creditsBalance: { gte: amount },
      },
      data: {
        creditsBalance: { decrement: amount },
      },
    });

    if (updated.count === 0) {
      throw new InsufficientCreditsError(amount);
    }

    const user = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { creditsBalance: true },
    });

    await tx.creditTransaction.create({
      data: {
        userId,
        projectId: projectId ?? null,
        amount: -amount,
        balanceAfter: user.creditsBalance,
        reason,
      },
    });

    return user.creditsBalance;
  });
};

export const refundCredits = async (
  userId: string,
  amount: number,
  reason: string,
  projectId?: string
): Promise<number> => {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: {
        creditsBalance: { increment: amount },
      },
      select: { creditsBalance: true },
    });

    await tx.creditTransaction.create({
      data: {
        userId,
        projectId: projectId ?? null,
        amount,
        balanceAfter: user.creditsBalance,
        reason,
      },
    });

    return user.creditsBalance;
  });
};

export const getUserUsage = async (userId: string) => {
  const [user, transactions] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        plan: true,
        creditsBalance: true,
        creditsResetAt: true,
      },
    }),
    prisma.creditTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return {
    ...user,
    costs: {
      tutorialSetup: TUTORIAL_SETUP_COST,
      mentorQuestion: MENTOR_QUESTION_COST,
    },
    transactions,
  };
};
