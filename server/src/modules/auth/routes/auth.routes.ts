import { Router } from "express";
import { requireAuth } from "../../../middleware/auth.middleware.ts";
import { passwordResetLimiter } from "../../../middleware/rate-limit.middleware.ts";
import { forgotPassword, resetPassword } from "../controllers/password-reset.controller.ts";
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
authRoutes.post("/forgot-password", passwordResetLimiter, forgotPassword);
authRoutes.post("/reset-password", passwordResetLimiter, resetPassword);
authRoutes.post("/refresh", refresh);
authRoutes.post("/logout", requireAuth, logout);
authRoutes.get("/me", requireAuth, getMe);
authRoutes.patch("/me", requireAuth, updateProfile);

export default authRoutes;
