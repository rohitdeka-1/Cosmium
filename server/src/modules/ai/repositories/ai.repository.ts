import prisma from "../../../config/database.ts";
import { MessageRole, ProjectState } from "../../../generated/prisma/enums.ts";
import type { Prisma } from "../../../generated/prisma/client.ts";
import type {
  ClarificationData,
  CurriculumPlan,
} from "../../projects/types/projects.types.ts";

export const findOwnedProjectWithContext = async (
  projectId: string,
  userId: string
) => {
  return prisma.project.findFirst({
    where: { id: projectId, userId },
    include: {
      files: {
        orderBy: { path: "asc" },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 15,
      },
    },
  });
};

export const saveClarificationData = async (
  projectId: string,
  clarificationData: ClarificationData
) => {
  return prisma.project.update({
    where: { id: projectId },
    data: {
      clarificationData: clarificationData as unknown as Prisma.InputJsonValue,
    },
  });
};

export const saveGeneratedSetup = async (
  projectId: string,
  data: {
    title: string;
    clarificationData: ClarificationData;
    curriculumPlan: CurriculumPlan;
  }
) => {
  return prisma.project.update({
    where: { id: projectId },
    data: {
      title: data.title,
      clarificationData:
        data.clarificationData as unknown as Prisma.InputJsonValue,
      curriculumPlan: data.curriculumPlan as unknown as Prisma.InputJsonValue,
      state: ProjectState.GUIDED_STEP,
      currentStepIndex: 0,
    },
  });
};

export const createChatMessage = async (data: {
  projectId: string;
  role: MessageRole;
  content: string;
  stepIndex?: number;
  toolCalls?: Record<string, unknown>;
}) => {
  return prisma.message.create({
    data: {
      projectId: data.projectId,
      role: data.role,
      content: data.content,
      stepIndex: data.stepIndex ?? null,
      ...(data.toolCalls !== undefined && {
        toolCalls: data.toolCalls as Prisma.InputJsonValue,
      }),
    },
  });
};
