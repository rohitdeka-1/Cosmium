import type { CookieOptions, Request, Response } from "express";
import {
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from "../schemas/auth.schema.ts";
import {
  AccountBannedError,
  BlockedEmailError,
  EmailVerificationError,
  getCurrentUser,
  InvalidCredentialsError,
  loginUser,
  logoutUser,
  refreshUserToken,
  registerUser,
  resendVerificationEmail,
  SessionExpiredError,
  UserAlreadyExistsError,
  verifyEmailToken,
} from "../services/auth.services.ts";
import { updateUserName } from "../repositories/auth.respository.ts";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";

const REFRESH_COOKIE_NAME = "refreshToken";
const REFRESH_COOKIE_MAX_AGE_MS = 28 * 24 * 60 * 60 * 1000;

const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/v1/auth",
  maxAge: REFRESH_COOKIE_MAX_AGE_MS,
};

const setRefreshCookie = (res: Response, refreshToken: string) => {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
};

const clearRefreshCookie = (res: Response) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/v1/auth",
  });
};

export const register = async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "validation Failed",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const result = await registerUser(parsed.data);
    if (result.requiresVerification) {
      res.status(200).json({
        success: true,
        message: "Verification link sent to your email",
        data: { requiresVerification: true, email: result.email },
      });
      return;
    }

    setRefreshCookie(res, result.refreshToken);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: { user: result.user, token: result.token },
    });
  } catch (err) {
    if (err instanceof AccountBannedError) {
      res.status(403).json({ success: false, code: "ACCOUNT_BANNED", message: err.message });
      return;
    }
    if (err instanceof BlockedEmailError) {
      res.status(400).json({ success: false, code: "BLOCKED_EMAIL_DOMAIN", message: err.message });
      return;
    }
    if (err instanceof UserAlreadyExistsError) {
      res.status(409).json({ success: false, message: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  const parsed = verifyEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const { user, token, refreshToken } = await verifyEmailToken(
      parsed.data.token
    );
    setRefreshCookie(res, refreshToken);
    res.status(201).json({
      success: true,
      message: "Email verified and account created",
      data: { user, token },
    });
  } catch (err) {
    if (err instanceof AccountBannedError) {
      res.status(403).json({ success: false, code: "ACCOUNT_BANNED", message: err.message });
      return;
    }
    if (err instanceof EmailVerificationError) {
      res.status(400).json({
        success: false,
        code: "INVALID_VERIFICATION_TOKEN",
        message: err.message,
      });
      return;
    }
    if (err instanceof UserAlreadyExistsError) {
      res.status(409).json({ success: false, message: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const resendVerification = async (
  req: Request,
  res: Response
): Promise<void> => {
  const parsed = resendVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    await resendVerificationEmail(parsed.data.email);
    res.status(200).json({
      success: true,
      message: "A new verification link has been sent to your email",
    });
  } catch (err) {
    if (err instanceof AccountBannedError) {
      res.status(403).json({ success: false, code: "ACCOUNT_BANNED", message: err.message });
      return;
    }
    if (err instanceof EmailVerificationError) {
      res.status(400).json({
        success: false,
        code: "INVALID_VERIFICATION_TOKEN",
        message: err.message,
      });
      return;
    }
    console.error(err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      message: "validation Failed",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const { user, token, refreshToken } = await loginUser(parsed.data);
    setRefreshCookie(res, refreshToken);
    res.status(200).json({
      success: true,
      message: "User logged in successfully",
      data: { user, token },
    });
  } catch (err) {
    if (err instanceof AccountBannedError) {
      res.status(403).json({ success: false, code: "ACCOUNT_BANNED", message: err.message });
      return;
    }
    if (err instanceof InvalidCredentialsError) {
      res.status(401).json({ success: false, message: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  try {
    const user = await getCurrentUser(req.user.userId);
    res.status(200).json({
      success: true,
      message: "User fetched successfully",
      data: user,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "User not found";

    res.status(404).json({
      success: false,
      message,
    });
  }
};

export const refresh = async (req: Request, res: Response): Promise<void> => {
  if (req.headers["x-requested-with"] !== "Cosmium") {
    res.status(403).json({
      success: false,
      message: "CSRF check failed",
    });
    return;
  }

  const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  if (!cookieToken) {
    clearRefreshCookie(res);
    res.status(401).json({
      success: false,
      code: "SESSION_EXPIRED",
      logout: true,
      message: "Missing refresh token",
    });
    return;
  }

  try {
    const result = await refreshUserToken(cookieToken);
    setRefreshCookie(res, result.refreshToken);
    res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      data: { token: result.token },
    });
  } catch (err) {
    if (err instanceof SessionExpiredError) {
      clearRefreshCookie(res);
      res.status(401).json({
        success: false,
        code: "SESSION_EXPIRED",
        logout: true,
        message: err.message,
      });
      return;
    }
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const logout = async (req: AuthRequest, res: Response
): Promise<void> => {
  if (req.headers["x-requested-with"] !== "Cosmium") {
    res.status(403).json({
      success: false,
      message: "CSRF check failed",
    });
    return;
  }

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  try {
    await logoutUser(req.user.userId);
    clearRefreshCookie(res);
    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateProfile = async (req: AuthRequest, res: Response
): Promise<void> => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({
        success: false,
        message: parsed.error.issues[0]?.message || "Invalid profile",
      });
    return;
  }
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }
  try {
    const user = await updateUserName(req.user.userId, parsed.data.name);
    res.status(200).json({ success: true, data: user });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Could not update profile" });
  }
};
