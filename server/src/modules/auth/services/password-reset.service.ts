import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import prisma from "../../../config/database.ts";
import envConfig from "../../../config/envConfig.ts";
import { sendPasswordResetEmail } from "./mailer.service.ts";

const RESET_VALIDITY_MS = 15 * 60 * 1000;
const RESEND_WAIT_MS = 60 * 1000;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export class InvalidResetLinkError extends Error {
  constructor() { super("This reset link is invalid or has expired. Please request a new one."); }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  // A short per-account cooldown also limits unwanted emails from distributed sources.
  const saved = await prisma.user.updateMany({
    where: {
      email,
      isBanned: false,
      OR: [
        { passwordResetExpiresAt: null },
        { passwordResetExpiresAt: { lte: new Date(now + RESET_VALIDITY_MS - RESEND_WAIT_MS) } },
      ],
    },
    data: {
      passwordResetHash: hashToken(token),
      passwordResetExpiresAt: new Date(now + RESET_VALIDITY_MS),
    },
  });
  if (!saved.count) return;

  const origin = envConfig.CORS_ORIGIN.split(",")[0].trim().replace(/\/+$/, "");
  // The fragment stays in the browser and is not included in HTTP request logs.
  const resetUrl = `${origin}/reset-password#token=${token}`;
  await sendPasswordResetEmail(email, resetUrl);
}

export async function changePasswordWithToken(token: string, password: string): Promise<void> {
  const passwordHash = await bcrypt.hash(password, 10);
  // One conditional database update consumes the link and revokes all sessions.
  const result = await prisma.user.updateMany({
    where: {
      passwordResetHash: hashToken(token),
      passwordResetExpiresAt: { gt: new Date() },
      isBanned: false,
    },
    data: {
      passwordHash,
      passwordResetHash: null,
      passwordResetExpiresAt: null,
      refreshTokenHash: null,
      tokenVersion: { increment: 1 },
    },
  });
  if (!result.count) throw new InvalidResetLinkError();
}
