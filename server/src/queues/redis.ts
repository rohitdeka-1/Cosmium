import { Redis } from "ioredis";
import envConfig from "../config/envConfig.ts";

/**
 * Creates a Redis connection for BullMQ when REDIS_URL is configured.
 * Returns null if REDIS_URL is not set so local dev works without Redis.
 */
export const createRedisConnection = (): Redis | null => {
  if (!envConfig.REDIS_URL) {
    return null;
  }

  return new Redis(envConfig.REDIS_URL, {
    // BullMQ requires maxRetriesPerRequest to be null
    maxRetriesPerRequest: null,
  });
};
