import { GoogleGenAI } from "@google/genai";
import envConfig from "../../../config/envConfig.ts";
import { MessageRole } from "../../../generated/prisma/enums.ts";
import type {
  ClarificationAnswer,
  ClarificationData,
  CurriculumPlan,
} from "../../projects/types/projects.types.ts";
import { vfsService } from "../../workspace/services/workspace.service.ts";
import {
  createChatMessage,
  findOwnedProjectWithContext,
  saveClarificationData,
  saveGeneratedSetup,
} from "../repositories/ai.repository.ts";
import type {
  ClarifyResponse,
  SetupGeneratedPayload,
  StuckRequestDTO,
} from "../types/ai.types.ts";
import {
  buildClarifyPrompt,
  buildSetupPrompt,
  buildStuckContextPrompt,
  CLARIFY_SYSTEM_PROMPT,
  SETUP_SYSTEM_PROMPT,
  STUCK_SYSTEM_PROMPT,
} from "./ai.prompts.ts";

const getAiClient = (): GoogleGenAI => {
  if (envConfig.GOOGLE_CLOUD_PROJECT) {
    return new GoogleGenAI({
      vertexai: true,
      project: envConfig.GOOGLE_CLOUD_PROJECT,
      location: envConfig.GOOGLE_CLOUD_LOCATION,
    });
  }

  if (envConfig.GEMINI_API_KEY) {
    return new GoogleGenAI({ apiKey: envConfig.GEMINI_API_KEY });
  }

  throw new Error(
    "Neither GOOGLE_CLOUD_PROJECT (Vertex AI) nor GEMINI_API_KEY is configured"
  );
};

const parseJsonResponse = <T>(raw: string | undefined): T => {
  if (!raw) {
    throw new Error("Empty response from AI");
  }
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
};

export const generateClarifyingQuestions = async (
  projectId: string,
  userId: string
): Promise<ClarifyResponse> => {
  const project = await findOwnedProjectWithContext(projectId, userId);
  if (!project) {
    throw new Error("Project not found");
  }

  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: envConfig.GEMINI_MODEL,
    contents: buildClarifyPrompt(project.topic, project.language),
    config: {
      systemInstruction: CLARIFY_SYSTEM_PROMPT,
      responseMimeType: "application/json",
    },
  });

  const parsed = parseJsonResponse<ClarifyResponse>(response.text);
  await saveClarificationData(projectId, { questions: parsed.questions });

  return parsed;
};

export const setupProjectWorkspace = async (
  projectId: string,
  userId: string,
  answers: ClarificationAnswer[]
) => {
  const project = await findOwnedProjectWithContext(projectId, userId);
  if (!project) {
    throw new Error("Project not found");
  }

  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: envConfig.GEMINI_MODEL,
    contents: buildSetupPrompt(project.topic, project.language, answers),
    config: {
      systemInstruction: SETUP_SYSTEM_PROMPT,
      responseMimeType: "application/json",
    },
  });

  const generated = parseJsonResponse<SetupGeneratedPayload>(response.text);

  // Scaffold folders first, then files into the Virtual File System
  const folders = generated.files.filter((f) => f.isDirectory);
  const files = generated.files.filter((f) => !f.isDirectory);

  for (const folder of folders) {
    await vfsService.createFolder(projectId, folder.path);
  }

  for (const file of files) {
    await vfsService.writeFile(
      projectId,
      file.path,
      file.content ?? "",
      file.language
    );
  }

  const existingClarification =
    (project.clarificationData as unknown as ClarificationData | null) ?? {
      questions: [],
    };

  const updatedProject = await saveGeneratedSetup(projectId, {
    title: generated.title || project.title,
    clarificationData: {
      questions: existingClarification.questions,
      answers,
    },
    curriculumPlan: generated.curriculumPlan,
  });

  const savedFiles = await vfsService.getSnapshot(projectId);

  return {
    project: updatedProject,
    files: savedFiles,
  };
};

export const streamStuckHelp = async (
  projectId: string,
  userId: string,
  input: StuckRequestDTO,
  onToken: (chunk: string) => void
): Promise<string> => {
  const project = await findOwnedProjectWithContext(projectId, userId);
  if (!project) {
    throw new Error("Project not found");
  }

  const userQuestion =
    input.question || "I am stuck on this step. What am I missing?";

  await createChatMessage({
    projectId,
    role: MessageRole.USER,
    content: userQuestion,
    stepIndex: project.currentStepIndex,
  });

  const prompt = buildStuckContextPrompt({
    topic: project.topic,
    currentStepIndex: project.currentStepIndex,
    curriculumPlan: project.curriculumPlan as unknown as CurriculumPlan | null,
    files: project.files,
    activeFilePath: input.activeFilePath,
    terminalOutput: input.terminalOutput,
    question: userQuestion,
    recentMessages: project.messages.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  });

  const ai = getAiClient();
  const stream = await ai.models.generateContentStream({
    model: envConfig.GEMINI_MODEL,
    contents: prompt,
    config: {
      systemInstruction: STUCK_SYSTEM_PROMPT,
    },
  });

  let fullReply = "";
  for await (const chunk of stream) {
    if (chunk.text) {
      fullReply += chunk.text;
      onToken(chunk.text);
    }
  }

  await createChatMessage({
    projectId,
    role: MessageRole.ASSISTANT,
    content: fullReply,
    stepIndex: project.currentStepIndex,
  });

  return fullReply;
};
