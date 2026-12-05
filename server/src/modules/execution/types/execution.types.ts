export interface RunCodeDTO {
  projectId: string;
  userId: string;
  entryFilePath?: string;
  language?: string;
  stdin?: string;
}

export interface ExecutionResult {
  language: string;
  version: string;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: string | null;
}
