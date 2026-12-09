import { Router } from "express";
import { authLimiter, aiLimiter } from "../middleware/rate-limit.middleware.ts";
import adminRoutes from "../modules/admin/routes/admin.routes.ts";
import aiRoutes from "../modules/ai/routes/ai.routes.ts";
import authRoutes from "../modules/auth/routes/auth.routes.ts";
import creditsRoutes from "../modules/credits/routes/credits.routes.ts";
import executionRoutes from "../modules/execution/routes/execution.routes.ts";
import paymentRoutes from "../modules/payments/routes/payments.routes.ts";
import ragRoutes from "../modules/rag/routes/rag.routes.ts";
import projectRoutes from "../modules/projects/routes/projects.routes.ts";
import workspaceRoutes from "../modules/workspace/routes/workspace.routes.ts";

const router = Router();

router.use("/auth", authLimiter, authRoutes);
router.use("/credits", creditsRoutes);
router.use("/payments", paymentRoutes);
router.use("/rag", ragRoutes);
router.use("/admin", adminRoutes);
router.use("/projects", projectRoutes);
router.use("/projects/:projectId/files", workspaceRoutes);
router.use("/projects/:projectId/ai", aiLimiter, aiRoutes);
router.use("/projects/:projectId", executionRoutes);

export default router;
