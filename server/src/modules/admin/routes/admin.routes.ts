import { Router } from "express";
import {
  requireAdmin,
  requireAuth,
} from "../../../middleware/auth.middleware.ts";
import {
  adjustUserCredits,
  banUser,
  deleteUser,
  listPlans,
  listTransactions,
  listUsers,
  overview,
  queueStats,
  rechargeUserCredits,
  updatePlan,
  updateUserPlan,
} from "../controllers/admin.controller.ts";

const adminRoutes = Router();

adminRoutes.use(requireAuth, requireAdmin);

adminRoutes.get("/overview", overview);
adminRoutes.get("/queues", queueStats);
adminRoutes.get("/users", listUsers);
adminRoutes.patch("/users/:userId/plan", updateUserPlan);
adminRoutes.patch("/users/:userId/ban", banUser);
adminRoutes.delete("/users/:userId", deleteUser);
adminRoutes.post("/users/:userId/credits", adjustUserCredits);
adminRoutes.post("/users/:userId/recharge", rechargeUserCredits);
adminRoutes.get("/transactions", listTransactions);
adminRoutes.get("/plans", listPlans);
adminRoutes.patch("/plans/:tier", updatePlan);

export default adminRoutes;
