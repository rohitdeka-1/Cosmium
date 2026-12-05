import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import { runCode } from "../controllers/execution.controller.ts";

const executionRoutes = Router({ mergeParams: true });

executionRoutes.use(requireAuth);

executionRoutes.post("/run", runCode);

export default executionRoutes;
