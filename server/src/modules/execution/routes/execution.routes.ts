import { Router } from "express";
import { executionLimiter } from "../../../middleware/rate-limit.middleware.ts";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import { listRuntimes, runCode } from "../controllers/execution.controller.ts";

const executionRoutes = Router({ mergeParams: true });

executionRoutes.use(requireAuth);

executionRoutes.post("/run", executionLimiter, runCode);
executionRoutes.get("/runtimes", listRuntimes);

export default executionRoutes;
