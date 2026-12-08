import type { Response } from "express";
import type { ProjectState } from "../../../generated/prisma/enums.ts";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import { NonEducationalTopicError } from "../../ai/services/topic-guard.ts";
import { AiUsageLimitError } from "../../ai/services/ai-usage-limit.ts";
import {
  createProjectSchema,
  projectIdParamSchema,
  updateProjectStateSchema,
} from "../schemas/projects.schema.ts";
import {
  createStudentProject,
  deleteStudentProject,
  getStudentProjectById,
  getStudentProjects,
  transitionProjectState,
} from "../services/projects.service.ts";

export const create = async (req: AuthRequest, res: Response
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const project = await createStudentProject({
      userId: req.user.userId,
      ...parsed.data,
    });
    res.status(201).json({ success: true, data: project });
  } catch (err) {
    if (err instanceof AiUsageLimitError) {
      res.status(429).json({ success: false, code: "AI_USAGE_LIMIT", message: err.message });
      return;
    }
    if (err instanceof NonEducationalTopicError) {
      res.status(400).json({
        success: false,
        code: "NON_EDUCATIONAL_TOPIC",
        message: err.message,
      });
      return;
    }
    const message =
      err instanceof Error ? err.message : "Failed to create project";
    res.status(500).json({ success: false, message });
  }
};

export const list = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  try {
    const projects = await getStudentProjects(req.user.userId);
    res.status(200).json({ success: true, data: projects });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch projects";
    res.status(500).json({ success: false, message });
  }
};

export const getById = async (req: AuthRequest, res: Response
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  const parsedParams = projectIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid project ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const project = await getStudentProjectById(
      parsedParams.data.projectId,
      req.user.userId,
    );
    res.status(200).json({ success: true, data: project });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Project not found";
    const status = message === "Project not found" ? 404 : 500;
    res.status(status).json({ success: false, message });
  }
};

export const updateState = async (req: AuthRequest, res: Response
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  const parsedParams = projectIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid project ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  const parsedBody = updateProjectStateSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const updated = await transitionProjectState(
      parsedParams.data.projectId,
      req.user.userId,
      {
        state: parsedBody.data.state as ProjectState,
        currentStepIndex: parsedBody.data.currentStepIndex,
      },
    );
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update project state";
    const status =
      message === "Project not found"
        ? 404
        : message.startsWith("Invalid state transition") ||
            message.startsWith("Step index")
          ? 400
          : 500;
    res.status(status).json({ success: false, message });
  }
};

export const remove = async (req: AuthRequest, res: Response
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }

  const parsedParams = projectIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({
      success: false,
      message: "Invalid project ID",
      errors: parsedParams.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const result = await deleteStudentProject(
      parsedParams.data.projectId,
      req.user.userId,
    );
    res.status(200).json({
      success: true,
      message: "Project and related workspace deleted",
      data: result,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete project";
    const status = message === "Project not found" ? 404 : 500;
    res.status(status).json({ success: false, message });
  }
};
