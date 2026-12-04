import { Router } from "express"
import aiRoutes from "../modules/ai/routes/ai.routes.ts"
import authRoutes from "../modules/auth/routes/auth.routes.ts"
import projectRoutes from "../modules/projects/routes/projects.routes.ts"
import workspaceRoutes from "../modules/workspace/routes/workspace.routes.ts"

const router = Router();

router.use("/auth", authRoutes)
router.use("/projects", projectRoutes)
router.use("/projects/:projectId/files", workspaceRoutes)
router.use("/projects/:projectId/ai", aiRoutes)

export default router;
