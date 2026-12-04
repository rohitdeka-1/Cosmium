import prisma from "../../../config/database.ts";
import type { CreateEntryDTO, SaveFileDTO } from "../types/workspace.types.ts";

export const findOwnedProject = async (projectId: string, userId: string) => {
  return prisma.project.findFirst({
    where: { id: projectId, userId },
    select: { id: true },
  });
};

export const listWorkspaceFiles = async (projectId: string) => {
  return prisma.workspaceFile.findMany({
    where: { projectId },
    orderBy: [{ isDirectory: "desc" }, { path: "asc" }],
  });
};

export const findWorkspaceEntry = async (projectId: string, path: string) => {
  return prisma.workspaceFile.findUnique({
    where: {
      projectId_path: { projectId, path },
    },
  });
};

export const upsertWorkspaceFile = async (data: SaveFileDTO) => {
  return prisma.workspaceFile.upsert({
    where: {
      projectId_path: {
        projectId: data.projectId,
        path: data.path,
      },
    },
    update: {
      content: data.content,
      isDirectory: false,
      ...(data.language !== undefined && { language: data.language }),
    },
    create: {
      projectId: data.projectId,
      path: data.path,
      isDirectory: false,
      content: data.content,
      language: data.language ?? null,
    },
  });
};

export const createWorkspaceEntry = async (data: CreateEntryDTO) => {
  return prisma.workspaceFile.create({
    data: {
      projectId: data.projectId,
      path: data.path,
      isDirectory: data.isDirectory,
      content: data.isDirectory ? "" : (data.content ?? ""),
      language: data.isDirectory ? null : (data.language ?? null),
    },
  });
};

export const deleteWorkspaceEntry = async (projectId: string, path: string) => {
  return prisma.workspaceFile.deleteMany({
    where: {
      projectId,
      OR: [{ path }, { path: { startsWith: `${path}/` } }],
    },
  });
};
