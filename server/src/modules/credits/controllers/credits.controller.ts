import type { Request, Response } from "express";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import { getUserUsage } from "../services/credits.service.ts";
import { listSubscriptionPlans } from "../services/plans.service.ts";

export const getPublicPlans = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const plans = await listSubscriptionPlans(true);
    res.status(200).json({ success: true, data: plans });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch subscription plans";
    res.status(500).json({ success: false, message });
  }
};

export const getMyUsage = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const usage = await getUserUsage(req.user.userId);
    res.status(200).json({ success: true, data: usage });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch usage";
    res.status(500).json({ success: false, message });
  }
};
