import type { Response } from "express";
import type { PlanTier } from "../../../generated/prisma/enums.ts";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import {
  adjustCreditsSchema,
  banUserSchema,
  planTierParamSchema,
  rechargeCreditsSchema,
  updateSubscriptionPlanSchema,
  updateUserPlanSchema,
  userIdParamSchema,
} from "../schemas/admin.schema.ts";
import {
  listSubscriptionPlans,
  updateSubscriptionPlan,
} from "../../credits/services/plans.service.ts";
import { getAiQueueStats } from "../../../queues/ai.queue.ts";
import {
  AdminActionError,
  adjustAdminUserCredits,
  deleteAdminUser,
  getAdminOverview,
  listAdminUsers,
  listRecentCreditTransactions,
  rechargeAdminUserCredits,
  setAdminUserBanStatus,
  updateAdminUserPlan,
} from "../services/admin.service.ts";

export const overview = async (_req: AuthRequest, res: Response
): Promise<void> => {
  try {
    const data = await getAdminOverview();
    res.status(200).json({ success: true, data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load admin overview";
    res.status(500).json({ success: false, message });
  }
};

export const listUsers = async (req: AuthRequest, res: Response
): Promise<void> => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : undefined;

  try {
    const users = await listAdminUsers(search);
    res.status(200).json({ success: true, data: users });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load users";
    res.status(500).json({ success: false, message });
  }
};

export const updateUserPlan = async (req: AuthRequest, res: Response
): Promise<void> => {
  const parsedParams = userIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid user ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  const parsedBody = updateUserPlanSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = await updateAdminUserPlan(
      parsedParams.data.userId,
      parsedBody.data.plan as PlanTier,
      parsedBody.data.resetCredits,
    );
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update user plan";
    const status = message === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message });
  }
};

export const adjustUserCredits = async (req: AuthRequest, res: Response
): Promise<void> => {
  const parsedParams = userIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid user ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  const parsedBody = adjustCreditsSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = await adjustAdminUserCredits(
      parsedParams.data.userId,
      parsedBody.data.amount,
      parsedBody.data.reason,
    );
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to adjust credits";
    const status = message === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message });
  }
};

export const rechargeUserCredits = async (req: AuthRequest, res: Response
): Promise<void> => {
  const parsedParams = userIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid user ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  const parsedBody = rechargeCreditsSchema.safeParse(req.body ?? {});
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = await rechargeAdminUserCredits(
      parsedParams.data.userId,
      parsedBody.data.amount,
    );
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to recharge credits";
    const status = message === "User not found" ? 404 : 500;
    res.status(status).json({ success: false, message });
  }
};

export const listTransactions = async (_req: AuthRequest, res: Response
): Promise<void> => {
  try {
    const transactions = await listRecentCreditTransactions();
    res.status(200).json({ success: true, data: transactions });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load transactions";
    res.status(500).json({ success: false, message });
  }
};

export const listPlans = async (_req: AuthRequest, res: Response
): Promise<void> => {
  try {
    const plans = await listSubscriptionPlans(false);
    res.status(200).json({ success: true, data: plans });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load subscription plans";
    res.status(500).json({ success: false, message });
  }
};

export const updatePlan = async (req: AuthRequest, res: Response
): Promise<void> => {
  const parsedParams = planTierParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid plan tier",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  const parsedBody = updateSubscriptionPlanSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const updated = await updateSubscriptionPlan(
      parsedParams.data.tier as PlanTier,
      parsedBody.data,
    );
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update subscription plan";
    res.status(500).json({ success: false, message });
  }
};

export const queueStats = async (_req: AuthRequest, res: Response
): Promise<void> => {
  try {
    const stats = await getAiQueueStats();
    res.status(200).json({ success: true, data: stats });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load queue stats";
    res.status(500).json({ success: false, message });
  }
};

export const banUser = async (req: AuthRequest, res: Response
): Promise<void> => {
  const parsedParams = userIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid user ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  const parsedBody = banUserSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const user = await setAdminUserBanStatus(
      parsedParams.data.userId,
      parsedBody.data.banned,
      req.user!.userId,
      req.user!.email,
      parsedBody.data.reason,
    );
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    if (err instanceof AdminActionError) {
      res.status(err.status).json({ success: false, message: err.message });
      return;
    }
    const message =
      err instanceof Error ? err.message : "Failed to update ban status";
    res.status(500).json({ success: false, message });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response
): Promise<void> => {
  const parsedParams = userIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid user ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const deleted = await deleteAdminUser(
      parsedParams.data.userId,
      req.user!.userId,
    );
    res.status(200).json({ success: true, data: deleted });
  } catch (err) {
    if (err instanceof AdminActionError) {
      res.status(err.status).json({ success: false, message: err.message });
      return;
    }
    const message =
      err instanceof Error ? err.message : "Failed to delete user";
    res.status(500).json({ success: false, message });
  }
};
