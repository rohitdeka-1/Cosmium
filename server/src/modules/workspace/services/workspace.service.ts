import {
  bufferWorkspaceDraft,
  clearFlushedDrafts,
  getBufferedDrafts,
  removeBufferedDraft,
} from "../../../queues/workspace.queue.ts";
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

/**
 * Overlays any un-flushed Redis drafts on top of PostgreSQL workspace files
 * so reads (IDE, AI tutor, and code execution) always see the latest edits.
 */
export const mergeBufferedDrafts = async <
  T extends { path: string; content: string; language?: string | null; isDirectory?: boolean },
>(
  projectId: string,
  files: T[],
): Promise<T[]> => {
  const drafts = await getBufferedDrafts(projectId);
  if (drafts.size === 0) return files;

  const seen = new Set<string>();
  const merged = files.map((file) => {
    seen.add(file.path);
    const draft = drafts.get(file.path);
    if (!draft || file.isDirectory) return file;
    return {
      ...file,
      content: draft.content,
      ...(draft.language !== undefined ? { language: draft.language } : {}),
    };
  });

  return merged;
};

/**
 * Flushes all buffered Redis drafts for a project into PostgreSQL.
 */
export const flushProjectDrafts = async (projectId: string): Promise<void> => {
  const drafts = await getBufferedDrafts(projectId);
  if (drafts.size === 0) return;

  const flushedTimestamps = new Map<string, number>();

  await Promise.all(
    Array.from(drafts.entries()).map(async ([path, draft]) => {
      await upsertWorkspaceFile({
        projectId,
        path,
        content: draft.content,
        language: draft.language,
      });
      flushedTimestamps.set(path, draft.updatedAt);
    }),
  );

  await clearFlushedDrafts(projectId, flushedTimestamps);
};

export const getProjectFiles = async (projectId: string, userId: string) => {
  await assertOwnership(projectId, userId);
  const files = await listWorkspaceFiles(projectId);
  return mergeBufferedDrafts(projectId, files);
};

export const saveProjectFile = async (projectId: string, userId: string, input: SaveFileInput
) => {
  await assertOwnership(projectId, userId);
  const path = normalizeWorkspacePath(input.path);

  const buffered = await bufferWorkspaceDraft(
    projectId,
    path,
    input.content,
    input.language,
  );
  if (buffered) {
    return {
      projectId,
      path,
      content: input.content,
      language: input.language ?? null,
      buffered: true,
    };
  }

  return upsertWorkspaceFile({
    projectId,
    path,
    content: input.content,
    language: input.language,
  });
};

export const createProjectEntry = async (projectId: string, userId: string, input: CreateEntryInput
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

export const deleteProjectEntry = async (projectId: string, userId: string, rawPath: string
) => {
  await assertOwnership(projectId, userId);
  const path = normalizeWorkspacePath(rawPath);

  const existing = await findWorkspaceEntry(projectId, path);
  if (!existing) {
    throw new Error("File or folder not found");
  }

  await Promise.all([
    deleteWorkspaceEntry(projectId, path),
    removeBufferedDraft(projectId, path),
  ]);
  return { deletedPath: path };
};

export const vfsService = {
  getSnapshot: async (projectId: string) => {
    const files = await listWorkspaceFiles(projectId);
    return mergeBufferedDrafts(projectId, files);
  },
  writeFile: (projectId: string, rawPath: string, content: string, language?: string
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
