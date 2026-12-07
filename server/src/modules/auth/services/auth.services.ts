import { createHash, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  createUser,
  findUserByCanonicalEmail,
  findUserByEmail,
  findUserId,
  findUserWithRefreshTokenById,
  revokeUserSession,
  updateUserRefreshToken,
} from "../repositories/auth.respository.ts";
import {
  assertAllowedRegistrationEmail,
  BlockedEmailError,
  normalizeCanonicalEmail,
} from "./email-guard.ts";
import {
  isEmailVerificationEnabled,
  sendVerificationLinkEmail,
} from "./mailer.service.ts";
import {
  buildVerificationUrl,
  consumeVerificationToken,
  createVerificationToken,
  EmailVerificationError,
  getPendingVerification,
} from "./verification.service.ts";
export { BlockedEmailError, EmailVerificationError };
import type {
  AuthServiceResult,
  JWTUser,
  LoginDTO,
  RefreshResponse,
  RegisterDTO,
  safeUser,
} from "../types/auth.types.ts";
import envConfig from "../../../config/envConfig.ts";
import { getPlanAllowance } from "../../credits/services/plans.service.ts";
import { PlanTier } from "../../../generated/prisma/enums.ts";

export class UserAlreadyExistsError extends Error { }
export class InvalidCredentialsError extends Error { }
export class SessionExpiredError extends Error { }
export class AccountBannedError extends Error { }

const hashToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

const signToken = (payload: JWTUser) => {
  return jwt.sign(payload, envConfig.JWT_SECRET!, {
    expiresIn: envConfig.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
};

const signRefreshToken = (payload: JWTUser) => {
  return jwt.sign(
    { ...payload, jti: randomUUID() },
    envConfig.REFRESH_TOKEN_SECRET!,
    { expiresIn: envConfig.REFRESH_TOKEN_EXPIRES_IN } as jwt.SignOptions,
  );
};

export type RegisterResult =
  | ({ requiresVerification: false } & AuthServiceResult)
  | { requiresVerification: true; email: string };

const issueAuthSession = async (
  user: safeUser,
  tokenVersion: number
): Promise<AuthServiceResult> => {
  const payload: JWTUser = { userId: user.id, email: user.email, tokenVersion };
  const token = signToken(payload);
  const refreshToken = signRefreshToken(payload);
  await updateUserRefreshToken(user.id, hashToken(refreshToken));
  return { user, token, refreshToken };
};

export const registerUser = async (
  data: RegisterDTO
): Promise<RegisterResult> => {
  await assertAllowedRegistrationEmail(data.email);
  const canonicalEmail = normalizeCanonicalEmail(data.email);

  const [existingUser, existingCanonical] = await Promise.all([
    findUserByEmail(data.email),
    findUserByCanonicalEmail(canonicalEmail),
  ]);
  if (existingUser?.isBanned || existingCanonical?.isBanned) {
    throw new AccountBannedError("This account has been banned.");
  }
  if (existingUser || existingCanonical) {
    throw new UserAlreadyExistsError("An account with this email already exists");
  }

  const SALT = 10;
  const passwordHash = await bcrypt.hash(data.password, SALT);

  if (isEmailVerificationEnabled()) {
    const token = await createVerificationToken({
      name: data.name,
      email: data.email,
      canonicalEmail,
      passwordHash,
    });
    const verifyUrl = buildVerificationUrl(token);
    await sendVerificationLinkEmail({
      to: data.email,
      name: data.name,
      verifyUrl,
      expiresMinutes: 15,
    });
    return { requiresVerification: true, email: data.email };
  }

  let user;
  try {
    user = await createUser({
      name: data.name,
      email: data.email,
      canonicalEmail,
      passwordHash,
      creditsBalance: await getPlanAllowance(PlanTier.FREE),
    });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === "P2002"
    ) {
      throw new UserAlreadyExistsError("User already exists");
    }
    throw err;
  }

  const session = await issueAuthSession(user, 0);
  return { requiresVerification: false, ...session };
};

export const verifyEmailToken = async (
  token: string
): Promise<AuthServiceResult> => {
  const pending = await consumeVerificationToken(token);

  const [existingUser, existingCanonical] = await Promise.all([
    findUserByEmail(pending.email),
    findUserByCanonicalEmail(pending.canonicalEmail),
  ]);
  if (existingUser?.isBanned || existingCanonical?.isBanned) {
    throw new AccountBannedError("This account has been banned.");
  }
  if (existingUser || existingCanonical) {
    throw new UserAlreadyExistsError("An account with this email already exists");
  }

  const user = await createUser({
    name: pending.name,
    email: pending.email,
    canonicalEmail: pending.canonicalEmail,
    passwordHash: pending.passwordHash,
    creditsBalance: await getPlanAllowance(PlanTier.FREE),
  });

  return issueAuthSession(user, 0);
};

export const resendVerificationEmail = async (email: string): Promise<void> => {
  const pending = await getPendingVerification(email);
  if (!pending) {
    throw new EmailVerificationError(
      "No pending verification found for this email. Please sign up again."
    );
  }

  const token = await createVerificationToken({
    name: pending.name,
    email: pending.email,
    canonicalEmail: pending.canonicalEmail,
    passwordHash: pending.passwordHash,
  });
  const verifyUrl = buildVerificationUrl(token);
  await sendVerificationLinkEmail({
    to: pending.email,
    name: pending.name,
    verifyUrl,
    expiresMinutes: 15,
  });
};

export const loginUser = async (data: LoginDTO): Promise<AuthServiceResult> => {
  const user = await findUserByEmail(data.email);

  if (!user) {
    throw new InvalidCredentialsError("Invalid email or password");
  }

  if (user.isBanned) {
    throw new AccountBannedError(
      user.banReason
        ? `Your account has been banned: ${user.banReason}`
        : "Your account has been banned."
    );
  }

  const isMatch = await bcrypt.compare(data.password, user.passwordHash);

  if (!isMatch) {
    throw new InvalidCredentialsError("Invalid email or password");
  }

  const {
    passwordHash: _,
    refreshTokenHash: _rt,
    tokenVersion,
    creditsResetAt: _cra,
    isBanned: _ib,
    bannedAt: _ba,
    banReason: _br,
    ...rest
  } = user;

  const payload: JWTUser = { userId: user.id, email: user.email, tokenVersion };
  const token = signToken(payload);
  const refreshToken = signRefreshToken(payload);
  await updateUserRefreshToken(user.id, hashToken(refreshToken));

  return { user: rest, token, refreshToken };
};

export const refreshUserToken = async (refreshToken: string
): Promise<RefreshResponse> => {
  let decoded: JWTUser;
  try {
    decoded = jwt.verify(
      refreshToken,
      envConfig.REFRESH_TOKEN_SECRET!,
    ) as JWTUser;
  } catch {
    throw new SessionExpiredError(
      "Refresh token expired or invalid. Please log in again.",
    );
  }

  const user = await findUserWithRefreshTokenById(decoded.userId);
  if (user?.isBanned) {
    throw new SessionExpiredError("Your account has been banned.");
  }
  if (
    !user ||
    !user.refreshTokenHash ||
    user.refreshTokenHash !== hashToken(refreshToken) ||
    user.tokenVersion !== decoded.tokenVersion
  ) {
    throw new SessionExpiredError(
      "Session is no longer active. Please log in again.",
    );
  }

  const payload: JWTUser = {
    userId: user.id,
    email: user.email,
    tokenVersion: user.tokenVersion,
  };
  const newToken = signToken(payload);
  const newRefreshToken = signRefreshToken(payload);
  await updateUserRefreshToken(user.id, hashToken(newRefreshToken));

  return { token: newToken, refreshToken: newRefreshToken };
};

export const logoutUser = async (userId: string): Promise<void> => {
  await revokeUserSession(userId);
};

export const getCurrentUser = async (userId: string): Promise<safeUser> => {
  const user = await findUserId(userId);
  if (!user) {
    throw new Error("User not found");
  }
  return user;
};
