import envConfig from "../../../config/envConfig.ts";
import { findOwnedProject } from "../../workspace/repositories/workspace.repository.ts";
import {
  normalizeWorkspacePath,
  vfsService,
} from "../../workspace/services/workspace.service.ts";
import type { ExecutionResult, RunCodeDTO } from "../types/execution.types.ts";
import { prepareExecutionFiles } from "./execution-files.ts";

const EXTENSION_LANGUAGE_MAP: Record<string, string> = {
  ts: "typescript",
  tsx: "typescript",
  js: "javascript",
  jsx: "javascript",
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
  cs: "csharp",
  kt: "kotlin",
  swift: "swift",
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
    message?: string | null;
  };
  run: {
    stdout?: string;
    stderr?: string;
    code?: number | null;
    signal?: string | null;
    message?: string | null;
  };
}

export const getProjectRuntimes = async (projectId: string, userId: string) => {
  if (!(await findOwnedProject(projectId, userId)))
    throw new Error("Project not found");
  const url = new URL(envConfig.PISTON_API_URL);
  url.pathname = url.pathname.replace(/\/execute\/?$/, "/runtimes");
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok)
    throw new Error("Could not load installed sandbox runtimes");
  const runtimes: unknown = await response.json();
  if (!Array.isArray(runtimes))
    throw new Error("Invalid sandbox runtime response");
  return runtimes.filter(
    (runtime
    ): runtime is { language: string; version: string; aliases: string[] } =>
      !!runtime &&
      typeof runtime === "object" &&
      typeof runtime.language === "string" &&
      typeof runtime.version === "string" &&
      Array.isArray(runtime.aliases) &&
      runtime.aliases.every((alias: unknown) => typeof alias === "string"),
  );
};

const resolveLanguage = (explicitLang?: string, entryFilePath?: string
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

export const runProjectCode = async (dto: RunCodeDTO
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

  const language = resolveLanguage(dto.language, entryFile.path);

  const orderedFiles = await prepareExecutionFiles(
    language,
    entryFile,
    codeFiles,
  );

  const response = await fetch(envConfig.PISTON_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      language,
      version: "*",
      files: orderedFiles,
      stdin: dto.stdin ?? "",
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 400 && /runtime is unknown/i.test(errText)) {
      throw new Error(
        `The ${language} runtime is not installed or available in Piston. Install it on your Piston instance, then try again. See the local Piston setup in the README.`,
      );
    }
    throw new Error(
      `Sandbox execution failed (${response.status}): ${errText}`,
    );
  }

  const result = (await response.json()) as PistonResponse;
  const compileFailed =
    !!result.compile && (result.compile.code !== 0 || !!result.compile.signal);
  const compileErr = result.compile?.stderr ?? "";
  const runErr = result.run?.stderr ?? "";

  return {
    language: result.language,
    version: result.version,
    stdout: [result.compile?.stdout, result.run?.stdout]
      .filter(Boolean)
      .join("\n"),
    stderr: [compileErr, result.compile?.message, runErr, result.run?.message]
      .filter(Boolean)
      .join("\n"),
    exitCode: compileFailed
      ? (result.compile?.code ?? null)
      : (result.run?.code ?? null),
    signal: compileFailed
      ? (result.compile?.signal ?? null)
      : (result.run?.signal ?? null),
  };
};
