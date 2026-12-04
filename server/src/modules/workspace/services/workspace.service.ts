import {
  createWorkspaceEntry,
  deleteWorkspaceEntry,
  findOwnedProject,
  findWorkspaceEntry,
  listWorkspaceFiles,
  upsertWorkspaceFile,
} from "../repositories/workspace.repository.ts";
import type {
  CreateEntryInput,
  SaveFileInput,
} from "../schemas/workspace.schema.ts";

export const normalizeWorkspacePath = (rawPath: string): string => {
  const cleaned = rawPath
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/+/g, "/");

  if (!cleaned || cleaned.split("/").some((part) => part === "..")) {
    throw new Error("Invalid workspace path");
  }

  return cleaned;
};

const assertOwnership = async (projectId: string, userId: string) => {
  const project = await findOwnedProject(projectId, userId);
  if (!project) {
    throw new Error("Project not found");
  }
};

export const getProjectFiles = async (projectId: string, userId: string) => {
  await assertOwnership(projectId, userId);
  return listWorkspaceFiles(projectId);
};

export const saveProjectFile = async (
  projectId: string,
  userId: string,
  input: SaveFileInput
) => {
  await assertOwnership(projectId, userId);
  const path = normalizeWorkspacePath(input.path);

  return upsertWorkspaceFile({
    projectId,
    path,
    content: input.content,
    language: input.language,
  });
};

export const createProjectEntry = async (
  projectId: string,
  userId: string,
  input: CreateEntryInput
) => {
  await assertOwnership(projectId, userId);
  const path = normalizeWorkspacePath(input.path);

  const existing = await findWorkspaceEntry(projectId, path);
  if (existing) {
    throw new Error("File or folder already exists at this path");
  }

  return createWorkspaceEntry({
    projectId,
    path,
    isDirectory: input.isDirectory,
    content: input.content,
    language: input.language,
  });
};

export const deleteProjectEntry = async (
  projectId: string,
  userId: string,
  rawPath: string
) => {
  await assertOwnership(projectId, userId);
  const path = normalizeWorkspacePath(rawPath);

  const existing = await findWorkspaceEntry(projectId, path);
  if (!existing) {
    throw new Error("File or folder not found");
  }

  await deleteWorkspaceEntry(projectId, path);
  return { deletedPath: path };
};

// Internal VFS helpers for the AI Orchestrator (Milestone 5)
export const vfsService = {
  getSnapshot: (projectId: string) => listWorkspaceFiles(projectId),
  writeFile: (
    projectId: string,
    rawPath: string,
    content: string,
    language?: string
  ) =>
    upsertWorkspaceFile({
      projectId,
      path: normalizeWorkspacePath(rawPath),
      content,
      language,
    }),
  createFolder: async (projectId: string, rawPath: string) => {
    const path = normalizeWorkspacePath(rawPath);
    const existing = await findWorkspaceEntry(projectId, path);
    if (existing) return existing;

    return createWorkspaceEntry({
      projectId,
      path,
      isDirectory: true,
    });
  },
};
