import prisma from "../../../config/database.ts";
import { PlanTier } from "../../../generated/prisma/enums.ts";
import type { Prisma } from "../../../generated/prisma/client.ts";
import { PLAN_ALLOWANCES } from "./credits.service.ts";

const DEFAULT_PLANS = [
  {
    tier: PlanTier.FREE,
    name: "Free",
    description: "A place to get started.",
    priceInr: 0,
    creditsAllowance: 200,
    periodLabel: "one time",
    features: [
      "1 guided tutorial",
      "10 mentor questions",
      "Revisit your saved tutorial",
    ],
    exampleNote: "Your first tutorial is on us.",
    isFeatured: false,
    isActive: true,
    sortOrder: 0,
  },
  {
    tier: PlanTier.LEARNER,
    name: "Learner",
    description: "For the curious beginner.",
    priceInr: 149,
    creditsAllowance: 500,
    periodLabel: "per month",
    features: [
      "Example: 2 tutorials + 30 questions",
      "Personalized learning paths",
      "Revisit your saved tutorials",
    ],
    exampleNote: "A little progress, every week.",
    isFeatured: false,
    isActive: true,
    sortOrder: 1,
  },
  {
    tier: PlanTier.SCHOLAR,
    name: "Scholar",
    description: "For making learning a habit.",
    priceInr: 299,
    creditsAllowance: 1200,
    periodLabel: "per month",
    features: [
      "Example: 6 tutorials + 60 questions",
      "Personalized learning paths",
      "Revisit your saved tutorials",
    ],
    exampleNote: "More room to explore concepts.",
    isFeatured: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    tier: PlanTier.MASTER,
    name: "Master",
    description: "For deep mastery and prep.",
    priceInr: 599,
    creditsAllowance: 2600,
    periodLabel: "per month",
    features: [
      "Example: 13 tutorials + 130 questions",
      "Personalized learning paths",
      "Revisit your saved tutorials",
    ],
    exampleNote: "Keep learning, topic after topic.",
    isFeatured: false,
    isActive: true,
    sortOrder: 3,
  },
];

export const ensureDefaultPlans = async (): Promise<void> => {
  if (await prisma.subscriptionPlan.count() >= DEFAULT_PLANS.length) return;
  await prisma.subscriptionPlan.createMany({
    data: DEFAULT_PLANS.map((plan) => ({
      ...plan,
      features: plan.features as Prisma.InputJsonValue,
    })),
    skipDuplicates: true,
  });
};

export const listSubscriptionPlans = async (onlyActive: boolean) => {
  await ensureDefaultPlans();
  return prisma.subscriptionPlan.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    orderBy: { sortOrder: "asc" },
  });
};

export const getPlanAllowance = async (tier: PlanTier): Promise<number> => {
  await ensureDefaultPlans();
  const plan = await prisma.subscriptionPlan.findUnique({
    where: { tier },
    select: { creditsAllowance: true },
  });
  return plan?.creditsAllowance ?? PLAN_ALLOWANCES[tier];
};

export const updateSubscriptionPlan = async (
  tier: PlanTier,
  data: {
    name?: string;
    description?: string;
    priceInr?: number;
    creditsAllowance?: number;
    periodLabel?: string;
    features?: string[];
    exampleNote?: string;
    isFeatured?: boolean;
    isActive?: boolean;
    sortOrder?: number;
  }
) => {
  await ensureDefaultPlans();
  return prisma.subscriptionPlan.update({
    where: { tier },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.priceInr !== undefined && { priceInr: data.priceInr }),
      ...(data.creditsAllowance !== undefined && {
        creditsAllowance: data.creditsAllowance,
      }),
      ...(data.periodLabel !== undefined && { periodLabel: data.periodLabel }),
      ...(data.features !== undefined && {
        features: data.features as Prisma.InputJsonValue,
      }),
      ...(data.exampleNote !== undefined && { exampleNote: data.exampleNote }),
      ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
    },
  });
};
