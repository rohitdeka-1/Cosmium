import type { Response } from "express";
import type { AuthRequest } from "../../../middleware/auth.middleware.ts";
import { projectIdParamSchema } from "../../projects/schemas/projects.schema.ts";
import { InsufficientCreditsError } from "../../credits/services/credits.service.ts";
import { AiUsageLimitError } from "../services/ai-usage-limit.ts";
import {
  guidanceRequestSchema,
  setupSchema,
  stuckSchema,
} from "../schemas/ai.schema.ts";
import {
  generateClarifyingQuestions,
  generateProjectWalkthrough,
  generateStepGuidance,
  setupProjectWorkspace,
  streamStuckHelp,
} from "../services/ai.service.ts";

export const walkthrough = async (req: AuthRequest, res: Response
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
    const data = await generateProjectWalkthrough(
      params.data.projectId,
      req.user.userId,
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (
      message === "Project not found" ||
      message === "Learning plan not found"
    )
      res.status(404).json({ success: false, message });
    else {
      console.error("Failed to generate project walkthrough", err);
      res
        .status(502)
        .json({
          success: false,
          message:
            "Couldn't prepare the project walkthrough. Please try again.",
        });
    }
  }
};

export const guidance = async (req: AuthRequest, res: Response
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

  const body = guidanceRequestSchema.safeParse(req.body ?? {});

  if (!body.success) {
    res.status(400).json({ success: false, message: "Invalid step index" });
    return;
  }
  try {
    const data = await generateStepGuidance(
      params.data.projectId,
      req.user.userId,
      body.data.stepIndex,
      body.data.refresh,
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (
      message === "Project not found" ||
      message === "Current step not found"
    ) {
      res.status(404).json({ success: false, message });
    } else {
      console.error("Failed to generate step guidance", err);
      res
        .status(502)
        .json({
          success: false,
          message: "Couldn't prepare the step-by-step guide. Please try again.",
        });
    }
  }
};

const writeSseEvent = (res: Response, event: string, data: unknown) => {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
};

export const clarify = async (req: AuthRequest, res: Response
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

  try {
    const result = await generateClarifyingQuestions(
      parsedParams.data.projectId,
      req.user.userId,
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    if (err instanceof AiUsageLimitError) {
      res.status(429).json({ success: false, code: "AI_USAGE_LIMIT", message: err.message });
      return;
    }
    const message =
      err instanceof Error ? err.message : "Failed to generate questions";
    const status = message === "Project not found" ? 404 : 500;
    res.status(status).json({ success: false, message });
  }
};

export const setup = async (req: AuthRequest, res: Response): Promise<void> => {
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

  const parsedBody = setupSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const result = await setupProjectWorkspace(
      parsedParams.data.projectId,
      req.user.userId,
      parsedBody.data.answers,
    );
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    if (
      err instanceof InsufficientCreditsError ||
      (err instanceof Error && err.message.startsWith("Insufficient credits"))
    ) {
      res.status(402).json({
        success: false,
        code: "INSUFFICIENT_CREDITS",
        message: err.message,
      });
      return;
    }
    const message =
      err instanceof Error ? err.message : "Failed to setup workspace";
    const status =
      message === "Project not found"
        ? 404
        : message.startsWith("Please choose a programming language")
          ? 400
          : 500;
    res.status(status).json({ success: false, message });
  }
};

export const stuck = async (req: AuthRequest, res: Response): Promise<void> => {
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

  const parsedBody = stuckSchema.safeParse(req.body);
  if (!parsedBody.success) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: parsedBody.error.flatten().fieldErrors,
    });
    return;
  }

  const startStream = () => {
    if (!res.headersSent) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders();
    }
  };

  try {
    const fullReply = await streamStuckHelp(
      parsedParams.data.projectId,
      req.user.userId,
      parsedBody.data,
      (token) => {
        startStream();
        writeSseEvent(res, "token", { token });
      },
    );

    startStream();
    writeSseEvent(res, "done", { content: fullReply });
  } catch (err) {
    if (!res.headersSent) {
      if (
        err instanceof InsufficientCreditsError ||
        (err instanceof Error && err.message.startsWith("Insufficient credits"))
      ) {
        res.status(402).json({
          success: false,
          code: "INSUFFICIENT_CREDITS",
          message: err.message,
        });
        return;
      }
      const message =
        err instanceof Error ? err.message : "Failed to stream AI response";
      res.status(message === "Project not found" ? 404 : 502).json({
        success: false,
        message:
          message === "Project not found"
            ? message
            : "Failed to stream AI response",
      });
    } else {
      writeSseEvent(res, "error", { message: "Failed to stream AI response" });
    }
  } finally {
    res.end();
  }
};
