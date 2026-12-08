import { randomUUID } from "node:crypto";
import type { Redis } from "ioredis";
import jwt from "jsonwebtoken";
import envConfig from "../../../config/envConfig.ts";
import { createRedisConnection } from "../../../queues/redis.ts";

export interface PendingRegistration {
  name: string;
  email: string;
  canonicalEmail: string;
  passwordHash: string;
  termsAccepted: boolean;
  termsAcceptedAt: string;
  nonce: string;
  expiresAt: number;
}

interface VerificationJwtPayload {
  type: "email_verify";
  email: string;
  nonce: string;
}

export class EmailVerificationError extends Error {}

const VERIFY_TTL_SECONDS = 15 * 60; // 15 minutes

let redisClient: Redis | null | undefined;
const memoryStore = new Map<string, PendingRegistration>();

const getRedis = (): Redis | null => {
  if (redisClient === undefined) {
    redisClient = createRedisConnection();
  }
  return redisClient;
};

export const closeVerificationStore = async (): Promise<void> => {
  if (redisClient) await redisClient.quit();
  redisClient = undefined;
};

const verifyKey = (email: string) => `cosmium:verify:${email.toLowerCase()}`;

export const buildVerificationUrl = (token: string): string => {
  const clientOrigin = envConfig.CORS_ORIGIN.split(",")[0].trim().replace(/\/+$/, "");
  return `${clientOrigin}/workspace?verifyToken=${encodeURIComponent(token)}`;
};

export const createVerificationToken = async (
  data: Omit<PendingRegistration, "nonce" | "expiresAt">
): Promise<string> => {
  const nonce = randomUUID();
  const record: PendingRegistration = {
    ...data,
    nonce,
    expiresAt: Date.now() + VERIFY_TTL_SECONDS * 1000,
  };

  const key = verifyKey(data.email);
  const redis = getRedis();
  if (redis) {
    await redis.set(key, JSON.stringify(record), "EX", VERIFY_TTL_SECONDS);
  } else {
    memoryStore.set(key, record);
  }

  const payload: VerificationJwtPayload = {
    type: "email_verify",
    email: data.email.toLowerCase(),
    nonce,
  };

  return jwt.sign(payload, envConfig.JWT_SECRET, { expiresIn: "15m" });
};

export const getPendingVerification = async (
  email: string
): Promise<PendingRegistration | null> => {
  const key = verifyKey(email);
  const redis = getRedis();

  if (redis) {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as PendingRegistration) : null;
  }

  const record = memoryStore.get(key) ?? null;
  if (record && Date.now() > record.expiresAt) {
    memoryStore.delete(key);
    return null;
  }
  return record;
};

export const consumeVerificationToken = async (
  token: string
): Promise<PendingRegistration> => {
  let decoded: VerificationJwtPayload;
  try {
    decoded = jwt.verify(token, envConfig.JWT_SECRET) as VerificationJwtPayload;
  } catch {
    throw new EmailVerificationError(
      "Verification link is invalid or has expired. Please sign up again."
    );
  }

  if (decoded.type !== "email_verify" || !decoded.email || !decoded.nonce) {
    throw new EmailVerificationError("Invalid verification link.");
  }

  const key = verifyKey(decoded.email);
  const redis = getRedis();
  let record: PendingRegistration | null = null;

  if (redis) {
    // Compare the nonce and delete the matching record in one Redis operation.
    const result = await redis.eval(`
      local raw = redis.call("GET", KEYS[1])
      if not raw then return nil end
      local pending = cjson.decode(raw)
      if pending.nonce ~= ARGV[1] then return nil end
      redis.call("DEL", KEYS[1])
      return raw
    `, 1, key, decoded.nonce);
    if (typeof result === "string") record = JSON.parse(result) as PendingRegistration;
  } else {
    const pending = memoryStore.get(key);
    if (pending && pending.nonce === decoded.nonce && Date.now() <= pending.expiresAt) {
      memoryStore.delete(key);
      record = pending;
    }
  }

  if (!record) {
    throw new EmailVerificationError(
      "Verification link has already been used or expired. Please sign up again."
    );
  }

  return record;
};
