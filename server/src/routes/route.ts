import { Router } from "express"
import { authLimiter, aiLimiter } from "../middleware/rate-limit.middleware.ts"
import aiRoutes from "../modules/ai/routes/ai.routes.ts"
import authRoutes from "../modules/auth/routes/auth.routes.ts"
import executionRoutes from "../modules/execution/routes/execution.routes.ts"
import projectRoutes from "../modules/projects/routes/projects.routes.ts"
import workspaceRoutes from "../modules/workspace/routes/workspace.routes.ts"

const router = Router();

router.use("/auth", authLimiter, authRoutes)
router.use("/projects", projectRoutes)
router.use("/projects/:projectId/files", workspaceRoutes)
router.use("/projects/:projectId/ai", aiLimiter, aiRoutes)
router.use("/projects/:projectId", executionRoutes)

export default router;
