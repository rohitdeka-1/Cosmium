import prisma from "../../../config/database.ts";
import type {
  CreateProjectDTO,
  UpdateProjectStateDTO,
} from "../types/projects.types.ts";

export const createProject = async (data: CreateProjectDTO) => {
  const defaultTitle =
    data.title ??
    (data.topic.length > 60 ? `${data.topic.slice(0, 57)}...` : data.topic);

  return prisma.project.create({
    data: {
      userId: data.userId,
      topic: data.topic,
      title: defaultTitle,
      language: data.language ?? "typescript",
    },
  });
};

export const findProjectsByUserId = async (userId: string) => {
  const projects = await prisma.project.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      topic: true,
      language: true,
      state: true,
      curriculumPlan: true,
      currentStepIndex: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return projects.map(({ curriculumPlan, ...project }) => {
    const steps = curriculumPlan && typeof curriculumPlan === "object" && !Array.isArray(curriculumPlan)
      ? curriculumPlan.steps : null;
    const lessonTitles = Array.isArray(steps) ? steps.flatMap(step =>
      step && typeof step === "object" && !Array.isArray(step) && typeof step.title === "string" ? [step.title] : []
    ) : [];
    return { ...project, lessonTitles };
  });
};

export const findProjectById = async (projectId: string, userId: string) => {
  return prisma.project.findFirst({
    where: { id: projectId, userId },
    include: {
      files: {
        orderBy: { path: "asc" },
      },
      messages: {
        orderBy: { createdAt: "asc" },
        take: 30,
      },
    },
  });
};

export const updateProjectState = async (projectId: string, data: UpdateProjectStateDTO
) => {
  return prisma.project.update({
    where: { id: projectId },
    data: {
      state: data.state,
      ...(data.currentStepIndex !== undefined && {
        currentStepIndex: data.currentStepIndex,
      }),
    },
  });
};

export const deleteProjectById = async (projectId: string, userId: string) => {
  return prisma.project.deleteMany({
    where: { id: projectId, userId },
  });
};
