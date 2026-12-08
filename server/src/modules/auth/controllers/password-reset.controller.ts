import type { Request, Response } from "express";
import { forgotPasswordSchema, resetPasswordSchema } from "../schemas/auth.schema.ts";
import { isEmailVerificationEnabled } from "../services/mailer.service.ts";
import { changePasswordWithToken, InvalidResetLinkError, requestPasswordReset } from "../services/password-reset.service.ts";

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: "Enter a valid email address." });
    return;
  }
  if (!isEmailVerificationEnabled()) {
    res.status(503).json({ success: false, message: "Password reset is temporarily unavailable." });
    return;
  }
  // Respond without waiting for email delivery so response timing does not
  // reveal whether the address belongs to an account.
  void requestPasswordReset(parsed.data.email).catch((error: unknown) => {
    console.error("Password reset request failed", error instanceof Error ? error.name : "Unknown error");
  });
  res.status(200).json({ success: true, message: "If an account exists for this email, a reset link will be sent." });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || "Invalid request." });
    return;
  }
  try {
    await changePasswordWithToken(parsed.data.token, parsed.data.password);
    res.status(200).json({ success: true, message: "Password changed. Please sign in." });
  } catch (error) {
    if (error instanceof InvalidResetLinkError) {
      res.status(400).json({ success: false, message: error.message });
      return;
    }
    console.error("Password reset failed", error instanceof Error ? error.name : "Unknown error");
    res.status(500).json({ success: false, message: "Unable to reset password. Please try again." });
  }
}
