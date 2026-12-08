import type { ClarificationAnswer } from "../../modules/projects/types/projects.types.ts";

export const AI_QUEUE_NAME = "cosmium-ai-jobs";

export type AiJobMap = {
  "setup-workspace": {
    projectId: string;
    userId: string;
    answers: ClarificationAnswer[];
  };
  "generate-walkthrough": {
    projectId: string;
    userId: string;
  };
  "generate-guidance": {
    projectId: string;
    userId: string;
    stepIndex?: number;
    refresh?: boolean;
  };
};

export type AiJobName = keyof AiJobMap;

export type AiJobHandlers = {
  [K in AiJobName]: (data: AiJobMap[K]) => Promise<unknown>;
};

export const runAiJob = async (handlers: AiJobHandlers, name: string, data: unknown
): Promise<unknown> => {
  const handler = handlers[name as AiJobName] as
    ((payload: unknown) => Promise<unknown>) | undefined;

  if (!handler) {
    throw new Error(`No handler registered for AI job: ${name}`);
  }

  return handler(data);
};
