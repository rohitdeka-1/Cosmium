import { Queue, QueueEvents, Worker, type Job } from "bullmq";
import {
  AI_QUEUE_NAME,
  runAiJob,
  type AiJobHandlers,
  type AiJobMap,
  type AiJobName,
} from "./jobs/ai.jobs.ts";
import { createRedisConnection } from "./redis.ts";

let aiQueue: Queue | null = null;
let aiQueueEvents: QueueEvents | null = null;
let aiWorker: Worker | null = null;
let registeredHandlers: AiJobHandlers | null = null;

/**
 * Starts the BullMQ queue, events listener, and worker when REDIS_URL is set.
 */
export const startAiQueue = (handlers: AiJobHandlers): void => {
  registeredHandlers = handlers;

  const queueConn = createRedisConnection();
  const eventsConn = createRedisConnection();
  const workerConn = createRedisConnection();

  if (!queueConn || !eventsConn || !workerConn) {
    console.log("REDIS_URL not set — AI jobs will run directly without queue");
    return;
  }

  aiQueue = new Queue(AI_QUEUE_NAME, {
    connection: queueConn,
    defaultJobOptions: {
      attempts: 2,
      backoff: { type: "exponential", delay: 1500 },
      removeOnComplete: 100,
      removeOnFail: 100,
    },
  });

  aiQueueEvents = new QueueEvents(AI_QUEUE_NAME, { connection: eventsConn });

  aiWorker = new Worker(
    AI_QUEUE_NAME,
    async (job: Job) => {
      if (!registeredHandlers) {
        throw new Error("AI job handlers are not initialized");
      }
      return runAiJob(registeredHandlers, job.name, job.data);
    },
    {
      connection: workerConn,
      // Limit concurrent Gemini calls so we don't hit API rate limits
      concurrency: 3,
    }
  );

  aiWorker.on("failed", (job, err) => {
    console.error(`AI job failed [${job?.name ?? "unknown"}]:`, err.message);
  });

  console.log("BullMQ AI Queue & Worker started");
};

/**
 * Enqueues an AI job on BullMQ and waits for the worker result.
 * Falls back to direct execution when Redis is not configured.
 */
export const enqueueAiJob = async <K extends AiJobName, R>(
  name: K,
  data: AiJobMap[K],
  directFallback: (payload: AiJobMap[K]) => Promise<R>
): Promise<R> => {
  if (!aiQueue || !aiQueueEvents) {
    return directFallback(data);
  }

  const job = await aiQueue.add(name, data);
  const result = await job.waitUntilFinished(aiQueueEvents, 60_000);
  return result as R;
};

export const getAiQueueStats = async () => {
  if (!aiQueue) {
    return { enabled: false, waiting: 0, active: 0, completed: 0, failed: 0 };
  }

  const counts = await aiQueue.getJobCounts(
    "waiting",
    "active",
    "completed",
    "failed"
  );

  return {
    enabled: true,
    waiting: counts.waiting ?? 0,
    active: counts.active ?? 0,
    completed: counts.completed ?? 0,
    failed: counts.failed ?? 0,
  };
};

export const closeAiQueue = async (): Promise<void> => {
  await Promise.all([
    aiWorker?.close(),
    aiQueueEvents?.close(),
    aiQueue?.close(),
  ]);
};
