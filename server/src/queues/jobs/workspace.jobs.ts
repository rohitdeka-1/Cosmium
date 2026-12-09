export const WORKSPACE_QUEUE_NAME = "cosmium-workspace";

export type WorkspaceJobMap = {
  "flush-project-drafts": {
    projectId: string;
  };
};

export type WorkspaceJobName = keyof WorkspaceJobMap;

export type WorkspaceJobHandlers = {
  [K in WorkspaceJobName]: (data: WorkspaceJobMap[K]) => Promise<void>;
};

/**
 * Dispatches a BullMQ workspace job to its registered handler.
 */
export const runWorkspaceJob = async (
  handlers: WorkspaceJobHandlers,
  name: string,
  data: unknown,
): Promise<void> => {
  if (name === "flush-project-drafts") {
    return handlers["flush-project-drafts"](
      data as WorkspaceJobMap["flush-project-drafts"],
    );
  }

  throw new Error(`Unknown workspace job: ${name}`);
};
