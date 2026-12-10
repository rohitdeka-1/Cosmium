import type { Response } from "express";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import {
  importGithubSchema,
  sourceIdParamSchema,
  toggleSourceSchema,
  uploadDocumentSchema,
} from "../schemas/rag.schema.ts";
import {
  deleteUserKnowledgeSource,
  importGithubRepoSource,
  listUserKnowledgeSources,
  RagError,
  toggleUserKnowledgeSource,
  uploadDocumentSource,
} from "../services/rag.service.ts";

const handleRagError = (res: Response, err: unknown, fallback: string) => {
  if (err instanceof RagError) {
    res.status(err.status).json({ success: false, message: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : fallback;
  res.status(500).json({ success: false, message });
};

export const listSources = async (req: AuthRequest, res: Response) => {
  try {
    const sources = await listUserKnowledgeSources(req.user!.userId);
    res.status(200).json({ success: true, data: sources });
  } catch (err) {
    handleRagError(res, err, "Failed to load knowledge sources");
  }
};

export const uploadDocument = async (req: AuthRequest, res: Response) => {
  const parsed = uploadDocumentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Validation failed",
    });
    return;
  }

  try {
    const source = await uploadDocumentSource(req.user!.userId, parsed.data);
    res.status(201).json({ success: true, data: source });
  } catch (err) {
    handleRagError(res, err, "Failed to index document");
  }
};

export const importGithubRepo = async (req: AuthRequest, res: Response) => {
  const parsed = importGithubSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || "Validation failed",
    });
    return;
  }

  try {
    const source = await importGithubRepoSource(
      req.user!.userId,
      parsed.data.repoUrl,
      parsed.data.projectId,
    );
    res.status(201).json({ success: true, data: source });
  } catch (err) {
    handleRagError(res, err, "Failed to index GitHub repository");
  }
};

export const toggleSource = async (req: AuthRequest, res: Response) => {
  const parsedParams = sourceIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({ success: false, message: "Invalid source ID" });
    return;
  }
  const parsedBody = toggleSourceSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({ success: false, message: "Validation failed" });
    return;
  }

  try {
    const updated = await toggleUserKnowledgeSource(
      req.user!.userId,
      parsedParams.data.sourceId,
      parsedBody.data.isActive,
    );
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    handleRagError(res, err, "Failed to update source");
  }
};

export const deleteSource = async (req: AuthRequest, res: Response) => {
  const parsedParams = sourceIdParamSchema.safeParse(req.params);
  if (!parsedParams.success) {
    res.status(400).json({ success: false, message: "Invalid source ID" });
    return;
  }

  try {
    const deleted = await deleteUserKnowledgeSource(
      req.user!.userId,
      parsedParams.data.sourceId,
    );
    res.status(200).json({ success: true, data: deleted });
  } catch (err) {
    handleRagError(res, err, "Failed to delete source");
  }
};
