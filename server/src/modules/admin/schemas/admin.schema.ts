import { z } from "zod";

export const userIdParamSchema = z.object({
  userId: z.string().uuid("Invalid user ID"),
});

export const updateUserPlanSchema = z.object({
  plan: z.enum(["FREE", "LEARNER", "SCHOLAR", "MASTER"]),
  resetCredits: z.boolean().default(true),
});

export const adjustCreditsSchema = z.object({
  amount: z
    .number()
    .int()
    .refine((n) => n !== 0, "Amount cannot be zero"),
  reason: z.string().trim().min(2, "Reason is required").max(200),
});

export const rechargeCreditsSchema = z.object({
  amount: z
    .number()
    .int()
    .positive("Recharge amount must be positive")
    .optional(),
});

export const banUserSchema = z.object({
  banned: z.boolean(),
  reason: z.string().trim().max(300).optional(),
});

export const planTierParamSchema = z.object({
  tier: z.enum(["FREE", "LEARNER", "SCHOLAR", "MASTER"]),
});

export const updateSubscriptionPlanSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  description: z.string().trim().min(1).max(200).optional(),
  priceInr: z.number().int().min(0).max(2147483647).optional(),
  creditsAllowance: z.number().int().min(0).max(2147483647).optional(),
  periodLabel: z.string().trim().min(1).max(40).optional(),
  features: z
    .array(z.string().trim().min(1).max(120))
    .min(1)
    .max(30)
    .optional(),
  exampleNote: z.string().trim().min(1).max(160).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(2147483647).optional(),
});

export type UpdateUserPlanInput = z.infer<typeof updateUserPlanSchema>;
export type AdjustCreditsInput = z.infer<typeof adjustCreditsSchema>;
export type UpdateSubscriptionPlanInput = z.infer<
  typeof updateSubscriptionPlanSchema
>;
