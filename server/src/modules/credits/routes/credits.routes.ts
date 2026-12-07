import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  getMyUsage,
  getPublicPlans,
} from "../controllers/credits.controller.ts";

const creditsRoutes = Router();

creditsRoutes.get("/plans", getPublicPlans);
creditsRoutes.get("/me", requireAuth, getMyUsage);

export default creditsRoutes;
