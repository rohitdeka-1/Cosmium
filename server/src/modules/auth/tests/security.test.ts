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
