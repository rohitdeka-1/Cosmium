import { Queue, Worker, type Job } from "bullmq";
import type { Redis } from "ioredis";
import {
  WORKSPACE_QUEUE_NAME,
  runWorkspaceJob,
  type WorkspaceJobHandlers,
} from "./jobs/workspace.jobs.ts";
import { createRedisConnection } from "./redis.ts";

// How long to wait before flushing buffered Redis drafts to PostgreSQL.
const FLUSH_DELAY_MS = 15_000;
// Safety TTL so abandoned drafts don't stay in Redis forever.
const DRAFT_TTL_SECONDS = 24 * 60 * 60;

export interface BufferedDraft {
  content: string;
  language?: string;
  updatedAt: number;
}

let workspaceQueue: Queue | null = null;
let workspaceWorker: Worker | null = null;
let draftRedis: Redis | null = null;
let registeredHandlers: WorkspaceJobHandlers | null = null;

const draftHashKey = (projectId: string) => `cosmium:drafts:${projectId}`;

/**
 * Starts the BullMQ workspace queue and worker when REDIS_URL is set.
 * Falls back cleanly to direct PostgreSQL writes when Redis is unavailable.
 */
export const startWorkspaceQueue = (handlers: WorkspaceJobHandlers): void => {
  registeredHandlers = handlers;

  const queueConn = createRedisConnection();
  const workerConn = createRedisConnection();
  const redisConn = createRedisConnection();

  if (!queueConn || !workerConn || !redisConn) {
    console.log(
      "REDIS_URL not set — workspace saves will write directly to PostgreSQL",
    );
    return;
  }

  draftRedis = redisConn;

  workspaceQueue = new Queue(WORKSPACE_QUEUE_NAME, {
    connection: queueConn,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 100,
    },
  });

  workspaceWorker = new Worker(
    WORKSPACE_QUEUE_NAME,
    async (job: Job) => {
      if (!registeredHandlers) {
        throw new Error("Workspace job handlers are not initialized");
      }
      await runWorkspaceJob(registeredHandlers, job.name, job.data);
    },
    {
      connection: workerConn,
      // Serialize flushes so an older snapshot cannot overwrite a newer one.
      concurrency: 1,
    },
  );

  workspaceWorker.on("failed", (job, err) => {
    console.error(
      `Workspace job failed [${job?.name ?? "unknown"}]:`,
      err.message,
    );
  });

  console.log("BullMQ Workspace Draft Queue & Worker started");
};

/**
 * Saves a file draft to Redis and schedules a single delayed flush job.
 * Returns true if buffered in Redis, or false if Redis is not configured.
 */
export const bufferWorkspaceDraft = async (
  projectId: string,
  path: string,
  content: string,
  language?: string,
): Promise<boolean> => {
  if (!draftRedis || !workspaceQueue) {
    return false;
  }

  const key = draftHashKey(projectId);
  const payload: BufferedDraft = {
    content,
    language,
    updatedAt: Date.now(),
  };

  await draftRedis.hset(key, path, JSON.stringify(payload));
  await draftRedis.expire(key, DRAFT_TTL_SECONDS);

  // BullMQ generates a unique ID for each flush, including after earlier jobs finish.
  await workspaceQueue.add(
    "flush-project-drafts",
    { projectId },
    {
      delay: FLUSH_DELAY_MS,
    },
  );

  return true;
};

/**
 * Reads all buffered (un-flushed) drafts for a project from Redis.
 */
export const getBufferedDrafts = async (
  projectId: string,
): Promise<Map<string, BufferedDraft>> => {
  const result = new Map<string, BufferedDraft>();
  if (!draftRedis) return result;

  const raw = await draftRedis.hgetall(draftHashKey(projectId));
  for (const [path, json] of Object.entries(raw)) {
    try {
      result.set(path, JSON.parse(json) as BufferedDraft);
    } catch {
      // Ignore malformed cache entries
    }
  }
  return result;
};

/**
 * Removes a flushed draft field only if it was not edited again while flushing.
 */
export const clearFlushedDrafts = async (
  projectId: string,
  flushedDrafts: Map<string, BufferedDraft>,
): Promise<void> => {
  if (!draftRedis || flushedDrafts.size === 0) return;

  // Redis compares and deletes atomically. An edit arriving during the database
  // write must remain buffered for the next scheduled flush.
  const script = `
    local removed = 0
    for i = 1, #ARGV, 2 do
      if redis.call('HGET', KEYS[1], ARGV[i]) == ARGV[i + 1] then
        removed = removed + redis.call('HDEL', KEYS[1], ARGV[i])
      end
    end
    return removed
  `;
  const values = Array.from(flushedDrafts, ([path, draft]) => [path, JSON.stringify(draft)]).flat();
  await draftRedis.eval(script, 1, draftHashKey(projectId), ...values);
};

/**
 * Removes a single file (or folder prefix) from the Redis draft buffer on delete.
 */
export const removeBufferedDraft = async (
  projectId: string,
  path: string,
): Promise<void> => {
  if (!draftRedis) return;

  const key = draftHashKey(projectId);
  const allPaths = await draftRedis.hkeys(key);
  const matching = allPaths.filter(
    (entryPath) => entryPath === path || entryPath.startsWith(`${path}/`),
  );

  if (matching.length > 0) {
    await draftRedis.hdel(key, ...matching);
  }
};

export const closeWorkspaceQueue = async (): Promise<void> => {
  await Promise.all([
    workspaceWorker?.close(),
    workspaceQueue?.close(),
    draftRedis?.quit(),
  ]);
};
