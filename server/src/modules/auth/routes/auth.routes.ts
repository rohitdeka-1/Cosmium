import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import {
  getMe,
  login,
  logout,
  refresh,
  register,
  resendVerification,
  updateProfile,
  verifyEmail,
} from "../controllers/auth.controller.ts";

const authRoutes = Router();

authRoutes.post("/register", register);
authRoutes.post("/verify-email", verifyEmail);
authRoutes.post("/resend-verification", resendVerification);
authRoutes.post("/login", login);
authRoutes.post("/refresh", refresh);
authRoutes.post("/logout", requireAuth, logout);
authRoutes.get("/me", requireAuth, getMe);
authRoutes.patch("/me", requireAuth, updateProfile);

export default authRoutes;
