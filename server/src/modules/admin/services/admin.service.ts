import prisma from "../../../config/database.ts";
import envConfig from "../../../config/envConfig.ts";
import { PlanTier } from "../../../generated/prisma/enums.ts";
import { nextResetDate, PLAN_ALLOWANCES } from "../../credits/services/credits.service.ts";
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
      isBanned: true,
      bannedAt: true,
      banReason: true,
      createdAt: true,
      _count: {
        select: { projects: true },
      },
    },
  });
};

export const updateAdminUserPlan = async (userId: string, plan: PlanTier, resetCredits: boolean
) => {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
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
          creditsResetAt: plan === PlanTier.FREE ? null : nextResetDate(),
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

export const adjustAdminUserCredits = async (userId: string, amount: number, reason: string
) => {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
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

export const rechargeAdminUserCredits = async (userId: string, amount?: number) => {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { id: true, plan: true, creditsBalance: true },
    });
    if (!user) throw new Error("User not found");

    const plan = await tx.subscriptionPlan.findUnique({ where: { tier: user.plan }, select: { creditsAllowance: true } });
    const targetAllowance = plan?.creditsAllowance ?? PLAN_ALLOWANCES[user.plan];
    const newBalance = amount !== undefined
      ? user.creditsBalance + amount
      : Math.max(user.creditsBalance, targetAllowance);
    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        creditsBalance: newBalance,
        ...(user.plan !== PlanTier.FREE && { creditsResetAt: nextResetDate() }),
      },
      select: { id: true, name: true, email: true, plan: true, creditsBalance: true, creditsResetAt: true },
    });
    await tx.creditTransaction.create({
      data: {
        userId,
        amount: newBalance - user.creditsBalance,
        balanceAfter: newBalance,
        reason: amount !== undefined ? "ADMIN_RECHARGE_TOPUP" : "ADMIN_RECHARGE_REFILL",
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

export class AdminActionError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const isOwnerEmail = (email?: string): boolean =>
  Boolean(email && email.toLowerCase() === envConfig.OWNER_EMAIL);

export const setAdminUserBanStatus = async (
  userId: string,
  banned: boolean,
  actorUserId: string,
  actorEmail: string,
  reason?: string
) => {
  if (!banned && !isOwnerEmail(actorEmail)) {
    throw new AdminActionError(
      `Only the owner (${envConfig.OWNER_EMAIL}) can unban users.`,
      403
    );
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true },
  });
  if (!target) {
    throw new AdminActionError("User not found", 404);
  }

  if (banned) {
    if (target.id === actorUserId) {
      throw new AdminActionError("You cannot ban your own account.", 400);
    }
    if (isOwnerEmail(target.email)) {
      throw new AdminActionError("The owner account cannot be banned.", 403);
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: banned
      ? {
          isBanned: true,
          bannedAt: new Date(),
          banReason: reason?.trim() || null,
          refreshTokenHash: null,
          tokenVersion: { increment: 1 },
        }
      : {
          isBanned: false,
          bannedAt: null,
          banReason: null,
        },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      plan: true,
      creditsBalance: true,
      creditsResetAt: true,
      isBanned: true,
      bannedAt: true,
      banReason: true,
    },
  });
};

export const deleteAdminUser = async (
  userId: string,
  actorUserId: string
) => {
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true },
  });
  if (!target) {
    throw new AdminActionError("User not found", 404);
  }
  if (target.id === actorUserId) {
    throw new AdminActionError("You cannot delete your own account.", 400);
  }
  if (isOwnerEmail(target.email)) {
    throw new AdminActionError("The owner account cannot be deleted.", 403);
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  return { id: target.id, email: target.email };
};
