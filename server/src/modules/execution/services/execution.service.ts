import envConfig from "../../../config/envConfig.ts";
import { findOwnedProject } from "../../workspace/repositories/workspace.repository.ts";
import {
  normalizeWorkspacePath,
  vfsService,
} from "../../workspace/services/workspace.service.ts";
import type { ExecutionResult, RunCodeDTO } from "../types/execution.types.ts";

const EXTENSION_LANGUAGE_MAP: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  py: "python",
  cpp: "c++",
  cc: "c++",
  c: "c",
  java: "java",
  go: "go",
  rs: "rust",
  rb: "ruby",
  php: "php",
  sh: "bash",
};

const LANGUAGE_ALIASES: Record<string, string> = {
  ts: "typescript",
  js: "javascript",
  node: "javascript",
  py: "python",
  cpp: "c++",
};

interface PistonResponse {
  language: string;
  version: string;
  compile?: {
    stdout?: string;
    stderr?: string;
    code?: number | null;
    signal?: string | null;
  };
  run: {
    stdout?: string;
    stderr?: string;
    code?: number | null;
    signal?: string | null;
  };
}

const resolveLanguage = (
  explicitLang?: string,
  entryFilePath?: string
): string => {
  if (explicitLang) {
    const normalized = explicitLang.trim().toLowerCase();
    return LANGUAGE_ALIASES[normalized] ?? normalized;
  }
  if (entryFilePath) {
    const ext = entryFilePath.split(".").pop()?.toLowerCase();
    if (ext && EXTENSION_LANGUAGE_MAP[ext]) {
      return EXTENSION_LANGUAGE_MAP[ext];
    }
  }
  return "javascript";
};

export const runProjectCode = async (
  dto: RunCodeDTO
): Promise<ExecutionResult> => {
  const project = await findOwnedProject(dto.projectId, dto.userId);
  if (!project) {
    throw new Error("Project not found");
  }

  const allEntries = await vfsService.getSnapshot(dto.projectId);
  const codeFiles = allEntries.filter((f) => !f.isDirectory);
  if (codeFiles.length === 0) {
    throw new Error("No files found in workspace to execute");
  }

  const entryPath = dto.entryFilePath
    ? normalizeWorkspacePath(dto.entryFilePath)
    : codeFiles[0].path;

  const entryFile = codeFiles.find((f) => f.path === entryPath);
  if (!entryFile) {
    throw new Error(`Entry file not found: ${entryPath}`);
  }

  // Piston executes the first file in the array as the entrypoint
  const orderedFiles = [
    entryFile,
    ...codeFiles.filter((f) => f.path !== entryPath),
  ].map((f) => ({
    name: f.path,
    content: f.content,
  }));

  const language = resolveLanguage(dto.language, entryFile.path);

  const response = await fetch(envConfig.PISTON_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      language,
      version: "*",
      files: orderedFiles,
      stdin: dto.stdin ?? "",
      compile_timeout: 10000,
      run_timeout: 5000,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Sandbox execution failed (${response.status}): ${errText}`);
  }

  const result = (await response.json()) as PistonResponse;
  const compileErr = result.compile?.stderr ?? "";
  const runErr = result.run?.stderr ?? "";

  return {
    language: result.language,
    version: result.version,
    stdout: result.run?.stdout ?? "",
    stderr: [compileErr, runErr].filter(Boolean).join("\n"),
    exitCode: result.compile?.code && result.compile.code !== 0
      ? result.compile.code
      : (result.run?.code ?? null),
    signal: result.run?.signal ?? null,
  };
};
