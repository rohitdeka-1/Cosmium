import { ProjectState } from "../../../generated/prisma/enums.ts";
import { assertEducationalTopic } from "../../ai/services/topic-guard.ts";
import { consumeAiUsage } from "../../ai/services/ai-usage-limit.ts";
import { mergeBufferedDrafts } from "../../workspace/services/workspace.service.ts";

import {
  createProject,
  deleteProjectById,
  findProjectById,
  findProjectsByUserId,
  updateProjectState,
} from "../repositories/projects.repository.ts";

import type {
  CreateProjectDTO,
  CurriculumPlan,
  UpdateProjectStateDTO,
} from "../types/projects.types.ts";

const ALLOWED_TRANSITIONS: Record<ProjectState, ProjectState[]> = {
  [ProjectState.CLARIFYING]: [ProjectState.PLANNING, ProjectState.SCAFFOLDING],
  [ProjectState.PLANNING]: [ProjectState.SCAFFOLDING, ProjectState.GUIDED_STEP],
  [ProjectState.SCAFFOLDING]: [ProjectState.GUIDED_STEP],
  [ProjectState.GUIDED_STEP]: [
    ProjectState.CHECKING,
    ProjectState.COMPLETED,
    ProjectState.GUIDED_STEP,
  ],
  [ProjectState.CHECKING]: [ProjectState.GUIDED_STEP, ProjectState.COMPLETED],
  [ProjectState.COMPLETED]: [],
};

export const createStudentProject = async (data: CreateProjectDTO) => {
  await consumeAiUsage(data.userId, "project_creation");
  await assertEducationalTopic(data.topic);
  return createProject(data);
};

export const getStudentProjects = async (userId: string) => {
  return findProjectsByUserId(userId);
};

export const getStudentProjectById = async (projectId: string, userId: string
) => {
  const project = await findProjectById(projectId, userId);
  if (!project) {
    throw new Error("Project not found");
  }
  return {
    ...project,
    files: await mergeBufferedDrafts(projectId, project.files),
  };
};

export const transitionProjectState = async (projectId: string, userId: string, data: UpdateProjectStateDTO
) => {
  const project = await getStudentProjectById(projectId, userId);

  const allowedNext = ALLOWED_TRANSITIONS[project.state];
  if (!allowedNext.includes(data.state)) {
    throw new Error(
      `Invalid state transition from ${project.state} to ${data.state}`,
    );
  }

  if (data.currentStepIndex !== undefined && project.curriculumPlan) {
    const plan = project.curriculumPlan as unknown as CurriculumPlan;
    if (plan.steps && data.currentStepIndex >= plan.steps.length) {
      throw new Error("Step index exceeds curriculum plan length");
    }
  }

  return updateProjectState(projectId, data);
};

export const deleteStudentProject = async (projectId: string, userId: string
) => {
  const result = await deleteProjectById(projectId, userId);
  if (result.count === 0) {
    throw new Error("Project not found");
  }
  return { deletedProjectId: projectId };
};
