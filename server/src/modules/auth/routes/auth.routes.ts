import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import { getMe, login, register } from "../controllers/auth.controller.ts";

const authRoutes = Router();

authRoutes.post("/register", register);
authRoutes.post("/login", login);
authRoutes.get("/me", requireAuth, getMe)

export default authRoutes 