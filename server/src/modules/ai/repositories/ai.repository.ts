import prisma from "../../../config/database.ts";
import { MessageRole, ProjectState } from "../../../generated/prisma/enums.ts";
import type { Prisma } from "../../../generated/prisma/client.ts";
import type {
  ClarificationData,
  CurriculumPlan,
} from "../../projects/types/projects.types.ts";

// Store the first tour alongside the plan without overwriting other plan updates.
export const saveProjectWalkthrough = async (projectId: string, walkthrough: unknown, previous: unknown) => {
  const rows = await prisma.$queryRaw<Array<{ walkthrough: unknown }>>`
    UPDATE "projects"
    SET "curriculumPlan" = jsonb_set("curriculumPlan", '{walkthrough}', ${JSON.stringify(walkthrough)}::jsonb, true)
    WHERE "id" = ${projectId} AND "curriculumPlan" IS NOT NULL
      AND (NOT ("curriculumPlan" ? 'walkthrough') OR "curriculumPlan"->'walkthrough' = ${JSON.stringify(previous ?? null)}::jsonb)
    RETURNING "curriculumPlan"->'walkthrough' AS "walkthrough"
  `;
  return rows[0]?.walkthrough;
};

// Update only this step and only while the plan is still the one we read.
export const saveStepGuidance = async (
  projectId: string,
  stepIndex: number,
  originalStep: unknown,
  guidance: unknown,
) => {
  const rows = await prisma.$queryRaw<Array<{ guidance: unknown }>>`
    UPDATE "projects"
    SET "curriculumPlan" = jsonb_set(
      "curriculumPlan", ARRAY['steps', ${String(stepIndex)}, 'guidance'],
      ${JSON.stringify(guidance)}::jsonb, true
    )
    WHERE "id" = ${projectId}
      AND "curriculumPlan"->'steps'->${stepIndex}::int = ${JSON.stringify(originalStep)}::jsonb
    RETURNING "curriculumPlan"->'steps'->${stepIndex}::int->'guidance' AS "guidance"
  `;
  return rows[0]?.guidance;
};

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
    language: string;
    clarificationData: ClarificationData;
    curriculumPlan: CurriculumPlan;
  }
) => {
  return prisma.project.update({
    where: { id: projectId },
    data: {
      title: data.title,
      language: data.language,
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
