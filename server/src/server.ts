import app from "./app.ts";
import envConfig from "./config/envConfig.ts";
import prisma from "./config/database.ts";
import { closeAiQueue, startAiQueue } from "./queues/ai.queue.ts";
import {
  closeWorkspaceQueue,
  startWorkspaceQueue,
} from "./queues/workspace.queue.ts";
import { closeVerificationStore } from "./modules/auth/services/verification.service.ts";
import { flushProjectDrafts } from "./modules/workspace/services/workspace.service.ts";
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

    if (!envConfig.CASHFREE_APP_ID || !envConfig.CASHFREE_SECRET_KEY) {
      console.warn("Cashfree is not configured. Checkout will be unavailable until CASHFREE_APP_ID and CASHFREE_SECRET_KEY are set.");
    } else if (process.env.NODE_ENV === "production" && envConfig.CASHFREE_ENV === "sandbox") {
      console.warn("Cashfree is in sandbox mode. Checkout accepts test payments only.");
    }

    startAiQueue({
      "setup-workspace": (data) =>
        runSetupWorkspaceJob(data.projectId, data.userId, data.answers),
      "generate-walkthrough": (data) =>
        runProjectWalkthroughJob(data.projectId, data.userId),
      "generate-guidance": (data) =>
        runStepGuidanceJob(data.projectId, data.userId, data.stepIndex, data.refresh),
    });

    startWorkspaceQueue({
      "flush-project-drafts": (data) => flushProjectDrafts(data.projectId),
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
  await Promise.all([closeAiQueue(), closeWorkspaceQueue()]);
  await closeVerificationStore();
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
