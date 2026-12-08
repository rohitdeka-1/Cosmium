import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { registerSchema, loginSchema } from "../schemas/auth.schema.ts";

process.env.DATABASE_URL ||= "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET ||= "test-jwt-secret";
process.env.REFRESH_TOKEN_SECRET ||= "test-refresh-secret";
process.env.REDIS_URL = process.env.COSMIUM_TEST_REDIS_URL || "";
process.env.GOOGLE_APP_GMAIL = "";
process.env.GOOGLE_APP_PASSWORD = "";

test("new passwords respect bcrypt's byte limit without breaking existing logins", () => {
  const details = { name: "Test User", email: "test@example.com", termsAccepted: true };
  assert.equal(registerSchema.safeParse({ ...details, password: "short" }).success, false);
  assert.equal(registerSchema.safeParse({ ...details, password: "good-password", termsAccepted: false }).success, false);
  assert.equal(registerSchema.safeParse({ ...details, password: "good-password" }).success, true);
  assert.equal(registerSchema.safeParse({ ...details, password: "a".repeat(73) }).success, false);
  assert.equal(registerSchema.safeParse({ ...details, password: "😀".repeat(19) }).success, false);
  assert.equal(loginSchema.safeParse({ email: details.email, password: "short" }).success, true);
});

test("signup fails closed without email credentials", async () => {
  const { registerUser, EmailVerificationUnavailableError } = await import("../services/auth.services.ts");
  await assert.rejects(registerUser({ name: "Test User", email: "test@example.com", password: "good-password", termsAccepted: true }), EmailVerificationUnavailableError);
});

test("verification links are single-use, including concurrent attempts", async () => {
  const { createVerificationToken, consumeVerificationToken, closeVerificationStore } = await import("../services/verification.service.ts");
  const email = `${randomUUID()}@example.test`;
  const details = { name: "Test User", email, canonicalEmail: email, passwordHash: "test-hash", termsAccepted: true, termsAcceptedAt: new Date().toISOString() };
  try {
    const oldToken = await createVerificationToken(details);
    const currentToken = await createVerificationToken(details);
    await assert.rejects(consumeVerificationToken(oldToken));
    const results = await Promise.allSettled([consumeVerificationToken(currentToken), consumeVerificationToken(currentToken)]);
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(results.filter((result) => result.status === "rejected").length, 1);
    await assert.rejects(consumeVerificationToken(currentToken));
  } finally {
    await closeVerificationStore();
  }
});

test("password reset enforces password length and token format", async () => {
  const { resetPasswordSchema } = await import("../schemas/auth.schema.ts");
  const token = "ab".repeat(32);
  assert.equal(resetPasswordSchema.safeParse({ token, password: "valid-pass" }).success, true);
  assert.equal(resetPasswordSchema.safeParse({ token, password: "short" }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ token, password: "😀".repeat(19) }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ token: "not-a-token", password: "valid-pass" }).success, false);
});

test("reset consumes a matching unexpired token once and revokes sessions", async () => {
  const { createHash } = await import("node:crypto");
  const bcrypt = (await import("bcryptjs")).default;
  const { default: prisma } = await import("../../../config/database.ts");
  const { changePasswordWithToken, InvalidResetLinkError } = await import("../services/password-reset.service.ts");
  const token = "ca".repeat(32);
  let storedHash: string | null = createHash("sha256").update(token).digest("hex");
  let expiresAt = new Date(Date.now() + 60_000);
  let savedPassword = "";
  let refreshHash: string | null = "old-session";
  let tokenVersion = 4;
  const originalUpdate = prisma.user.updateMany;
  (prisma.user as any).updateMany = async ({ where, data }: any) => {
    if (where.passwordResetHash !== storedHash || expiresAt <= where.passwordResetExpiresAt.gt) return { count: 0 };
    assert.notEqual(where.passwordResetHash, token);
    savedPassword = data.passwordHash;
    storedHash = data.passwordResetHash;
    refreshHash = data.refreshTokenHash;
    tokenVersion += data.tokenVersion.increment;
    return { count: 1 };
  };
  try {
    const results = await Promise.allSettled([
      changePasswordWithToken(token, "new-password-1"),
      changePasswordWithToken(token, "new-password-2"),
    ]);
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(results.filter((result) => result.status === "rejected").length, 1);
    assert.equal(refreshHash, null);
    assert.equal(tokenVersion, 5);
    assert.ok(await bcrypt.compare("new-password-1", savedPassword) || await bcrypt.compare("new-password-2", savedPassword));
    await assert.rejects(changePasswordWithToken(token, "another-password"), InvalidResetLinkError);
    storedHash = createHash("sha256").update(token).digest("hex");
    expiresAt = new Date(Date.now() - 1_000);
    await assert.rejects(changePasswordWithToken(token, "another-password"), InvalidResetLinkError);
  } finally {
    (prisma.user as any).updateMany = originalUpdate;
  }
});
