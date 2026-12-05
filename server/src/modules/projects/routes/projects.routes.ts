import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  create,
  getById,
  list,
  remove,
  updateState,
} from "../controllers/projects.controller.ts";

const projectRoutes = Router();

projectRoutes.use(requireAuth);

projectRoutes.post("/", create);
projectRoutes.get("/", list);
projectRoutes.get("/:projectId", getById);
projectRoutes.patch("/:projectId/state", updateState);
projectRoutes.delete("/:projectId", remove);

export default projectRoutes;
