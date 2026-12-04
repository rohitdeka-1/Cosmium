import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  createEntry,
  deleteEntry,
  listFiles,
  saveFile,
} from "../controllers/workspace.controller.ts";

const workspaceRoutes = Router({ mergeParams: true });

workspaceRoutes.use(requireAuth);

workspaceRoutes.get("/", listFiles);
workspaceRoutes.put("/", saveFile);
workspaceRoutes.post("/create", createEntry);
workspaceRoutes.delete("/", deleteEntry);

export default workspaceRoutes;
