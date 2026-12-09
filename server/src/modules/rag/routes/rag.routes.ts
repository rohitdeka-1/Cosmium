import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  deleteSource,
  importGithubRepo,
  listSources,
  toggleSource,
  uploadDocument,
} from "../controllers/rag.controller.ts";

const ragRoutes = Router();

ragRoutes.use(requireAuth);

ragRoutes.get("/sources", listSources);
ragRoutes.post("/documents", uploadDocument);
ragRoutes.post("/github", importGithubRepo);
ragRoutes.patch("/sources/:sourceId", toggleSource);
ragRoutes.delete("/sources/:sourceId", deleteSource);

export default ragRoutes;
