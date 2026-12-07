import { GoogleGenAI } from "@google/genai";
import envConfig from "../../../config/envConfig.ts";

export class NonEducationalTopicError extends Error {}

const DEFAULT_REJECTION_MESSAGE =
  "Try asking something educational — for example, a coding concept, framework, or system you want to learn.";

const TOPIC_GUARD_PROMPT = `You are a strict topic classifier for Cosmium, an interactive coding and computer-science learning platform.
Decide whether the user's input is a legitimate educational/technical learning topic (programming, software engineering, algorithms, databases, web/mobile dev, DevOps, AI/ML, CS fundamentals, math/logic for coding) OR if it is gibberish, spam, casual chitchat, off-topic (e.g. jokes, dating, politics, random words), or harmful/malicious.

Return ONLY valid JSON:
{ "isEducational": true | false }`;

const looksLikeGibberish = (topic: string): boolean => {
  const trimmed = topic.trim();
  if (trimmed.length < 2) return true;
  if (/^[\d\W_]+$/.test(trimmed)) return true;
  if (/^(.)\1{4,}$/i.test(trimmed)) return true;

  // Reject single long random-looking token with no vowels (e.g. "asdfghjkl")
  const words = trimmed.split(/\s+/);
  if (
    words.length === 1 &&
    words[0].length >= 6 &&
    !/[aeiouy]/i.test(words[0])
  ) {
    return true;
  }

  return false;
};

const getAiClient = (): GoogleGenAI | null => {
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
  return null;
};

export const assertEducationalTopic = async (topic: string): Promise<void> => {
  if (looksLikeGibberish(topic)) {
    throw new NonEducationalTopicError(DEFAULT_REJECTION_MESSAGE);
  }

  const ai = getAiClient();
  if (!ai) return;

  try {
    const response = await ai.models.generateContent({
      model: envConfig.GEMINI_MODEL,
      contents: `User topic: "${topic}"`,
      config: {
        systemInstruction: TOPIC_GUARD_PROMPT,
        responseMimeType: "application/json",
      },
    });

    const raw = (response.text ?? "")
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    if (!raw) return;
    const parsed = JSON.parse(raw) as { isEducational?: boolean };
    if (parsed.isEducational === false) {
      throw new NonEducationalTopicError(DEFAULT_REJECTION_MESSAGE);
    }
  } catch (err) {
    if (err instanceof NonEducationalTopicError) {
      throw err;
    }
    // If classifier API transiently fails, don't block valid learners
  }
};
