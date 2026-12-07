import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  clarify,
  guidance,
  setup,
  stuck,
  walkthrough,
} from "../controllers/ai.controller.ts";

const aiRoutes = Router({ mergeParams: true });

aiRoutes.use(requireAuth);

aiRoutes.post("/clarify", clarify);
aiRoutes.post("/setup", setup);
aiRoutes.post("/guidance", guidance);
aiRoutes.post("/walkthrough", walkthrough);
aiRoutes.post("/stuck", stuck);

export default aiRoutes;
