import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  getMe,
  login,
  logout,
  refresh,
  register,
  updateProfile,
} from "../controllers/auth.controller.ts";

const authRoutes = Router();

authRoutes.post("/register", register);
authRoutes.post("/login", login);
authRoutes.post("/refresh", refresh);
authRoutes.post("/logout", requireAuth, logout);
authRoutes.get("/me", requireAuth, getMe);
authRoutes.patch("/me", requireAuth, updateProfile);

export default authRoutes;
