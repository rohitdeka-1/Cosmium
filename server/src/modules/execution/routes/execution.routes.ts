import { Router } from "express";
import { executionLimiter, projectSessionStatusLimiter } from "../../../middleware/rate-limit.middleware.ts";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import { listRuntimes, runCode } from "../controllers/execution.controller.ts";
import { projectSession } from "../controllers/project-session.controller.ts";

const executionRoutes = Router({ mergeParams: true });

executionRoutes.use(requireAuth);

executionRoutes.post("/run", executionLimiter, runCode);
executionRoutes.get("/runtimes", listRuntimes);
executionRoutes.post("/session/status", projectSessionStatusLimiter, projectSession);
executionRoutes.post("/session/:action", executionLimiter, projectSession);

export default executionRoutes;
