import type { Response } from "express";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import { projectIdParamSchema } from "../../projects/schemas/projects.schema.ts";
import {
  createEntrySchema,
  deleteEntrySchema,
  saveFileSchema,
} from "../schemas/workspace.schema.ts";
import {
  createProjectEntry,
  deleteProjectEntry,
  getProjectFiles,
  saveProjectFile,
} from "../services/workspace.service.ts";

const handleWorkspaceError = (res: Response, err: unknown, fallback: string) => {
  const message = err instanceof Error ? err.message : fallback;
  const status =
    message === "Project not found" || message === "File or folder not found"
      ? 404
      : message === "File or folder already exists at this path"
        ? 409
        : message === "Invalid workspace path"
          ? 400
          : 500;
  res.status(status).json({ success: false, message });
};

export const listFiles = async (
  req: AuthRequest,
  res: Response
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
    const files = await getProjectFiles(
      parsedParams.data.projectId,
      req.user.userId
    );
    res.status(200).json({ success: true, data: files });
  } catch (err) {
    handleWorkspaceError(res, err, "Failed to load workspace files");
  }
};

export const saveFile = async (
  req: AuthRequest,
  res: Response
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

  const parsedBody = saveFileSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const file = await saveProjectFile(
      parsedParams.data.projectId,
      req.user.userId,
      parsedBody.data
    );
    res.status(200).json({ success: true, data: file });
  } catch (err) {
    handleWorkspaceError(res, err, "Failed to save file");
  }
};

export const createEntry = async (
  req: AuthRequest,
  res: Response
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

  const parsedBody = createEntrySchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const entry = await createProjectEntry(
      parsedParams.data.projectId,
      req.user.userId,
      parsedBody.data
    );
    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    handleWorkspaceError(res, err, "Failed to create file or folder");
  }
};

export const deleteEntry = async (
  req: AuthRequest,
  res: Response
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

  const parsedBody = deleteEntrySchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const result = await deleteProjectEntry(
      parsedParams.data.projectId,
      req.user.userId,
      parsedBody.data.path
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    handleWorkspaceError(res, err, "Failed to delete file or folder");
  }
};
