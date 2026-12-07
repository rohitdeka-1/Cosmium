import app from "./app.ts";
import envConfig from "./config/envConfig.ts";
import prisma from "./config/database.ts";
import { closeAiQueue, startAiQueue } from "./queues/ai.queue.ts";
import { closeVerificationStore } from "./modules/auth/services/verification.service.ts";
import {
  runProjectWalkthroughJob,
  runSetupWorkspaceJob,
  runStepGuidanceJob,
} from "./modules/ai/services/ai.service.ts";

const PORT: number = envConfig.PORT;

const startServer = async () => {
  try {
    await prisma.$connect();
    console.log("Prisma Connected");

    startAiQueue({
      "setup-workspace": (data) =>
        runSetupWorkspaceJob(data.projectId, data.userId, data.answers),
      "generate-walkthrough": (data) =>
        runProjectWalkthroughJob(data.projectId, data.userId),
      "generate-guidance": (data) =>
        runStepGuidanceJob(data.projectId, data.userId, data.stepIndex),
    });

    app.listen(PORT, () => {
      console.log(`Server Started at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.log(error);
    process.exit(1);
  }
};

void startServer();

const shutdown = async () => {
  await closeAiQueue();
  await closeVerificationStore();
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
