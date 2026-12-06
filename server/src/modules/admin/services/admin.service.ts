import prisma from "../../../config/database.ts";
import type { PlanTier } from "../../../generated/prisma/enums.ts";
import { getPlanAllowance } from "../../credits/services/plans.service.ts";

export const getAdminOverview = async () => {
  const [totalUsers, totalProjects, spentAgg, planGroups] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
    prisma.creditTransaction.aggregate({
      where: { amount: { lt: 0 } },
      _sum: { amount: true },
    }),
    prisma.user.groupBy({
      by: ["plan"],
      _count: { _all: true },
    }),
  ]);

  return {
    totalUsers,
    totalProjects,
    totalCreditsSpent: Math.abs(spentAgg._sum.amount ?? 0),
    usersByPlan: planGroups.reduce<Record<string, number>>((acc, row) => {
      acc[row.plan] = row._count._all;
      return acc;
    }, {}),
  };
};

export const listAdminUsers = async (search?: string) => {
  return prisma.user.findMany({
    where: search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      plan: true,
      creditsBalance: true,
      creditsResetAt: true,
      createdAt: true,
      _count: {
        select: { projects: true },
      },
    },
  });
};

export const updateAdminUserPlan = async (
  userId: string,
  plan: PlanTier,
  resetCredits: boolean
) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, creditsBalance: true },
    });
    if (!existing) {
      throw new Error("User not found");
    }

    const newBalance = resetCredits
      ? await getPlanAllowance(plan)
      : existing.creditsBalance;

    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        plan,
        ...(resetCredits && {
          creditsBalance: newBalance,
          creditsResetAt: new Date(),
        }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        plan: true,
        creditsBalance: true,
        creditsResetAt: true,
      },
    });

    if (resetCredits) {
      await tx.creditTransaction.create({
        data: {
          userId,
          amount: newBalance - existing.creditsBalance,
          balanceAfter: newBalance,
          reason: `ADMIN_PLAN_CHANGE_${plan}`,
        },
      });
    }

    return updated;
  });
};

export const adjustAdminUserCredits = async (
  userId: string,
  amount: number,
  reason: string
) => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, creditsBalance: true },
    });
    if (!existing) {
      throw new Error("User not found");
    }

    const nextBalance = Math.max(0, existing.creditsBalance + amount);
    const actualDelta = nextBalance - existing.creditsBalance;

    const updated = await tx.user.update({
      where: { id: userId },
      data: { creditsBalance: nextBalance },
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        creditsBalance: true,
      },
    });

    await tx.creditTransaction.create({
      data: {
        userId,
        amount: actualDelta,
        balanceAfter: nextBalance,
        reason,
      },
    });

    return updated;
  });
};

export const listRecentCreditTransactions = async () => {
  return prisma.creditTransaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: {
        select: { id: true, name: true, email: true, plan: true },
      },
    },
  });
};
