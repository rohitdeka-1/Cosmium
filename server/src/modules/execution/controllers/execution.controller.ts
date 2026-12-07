import type { Response } from "express";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import { projectIdParamSchema } from "../../projects/schemas/projects.schema.ts";
import { runCodeSchema } from "../schemas/execution.schema.ts";
import {
  getProjectRuntimes,
  runProjectCode,
} from "../services/execution.service.ts";

export const listRuntimes = async (req: AuthRequest, res: Response
): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: "Unauthorized" });
    return;
  }
  const params = projectIdParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ success: false, message: "Invalid project ID" });
    return;
  }
  try {
    res.status(200).json({
      success: true,
      data: await getProjectRuntimes(params.data.projectId, req.user.userId),
    });
  } catch (err) {
    const message =
      err instanceof Error && err.message === "Project not found"
        ? err.message
        : "Could not load installed sandbox runtimes";
    res
      .status(message === "Project not found" ? 404 : 502)
      .json({ success: false, message });
  }
};

export const runCode = async (req: AuthRequest, res: Response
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

  const parsedBody = runCodeSchema.safeParse(req.body ?? {});
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const result = await runProjectCode({
      projectId: parsedParams.data.projectId,
      userId: req.user.userId,
      ...parsedBody.data,
    });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Code execution failed";
    const status =
      message === "Project not found" || message.startsWith("Entry file")
        ? 404
        : message.startsWith("No files") || message === "Invalid workspace path"
          ? 400
          : 500;
    res.status(status).json({ success: false, message });
  }
};
