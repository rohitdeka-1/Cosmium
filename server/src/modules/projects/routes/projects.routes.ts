import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  create,
  getById,
  list,
  updateState,
} from "../controllers/projects.controller.ts";

const projectRoutes = Router();

projectRoutes.use(requireAuth);

projectRoutes.post("/", create);
projectRoutes.get("/", list);
projectRoutes.get("/:projectId", getById);
projectRoutes.patch("/:projectId/state", updateState);

export default projectRoutes;
