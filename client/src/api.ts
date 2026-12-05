export type User = { id: string; name: string; email: string };
export type Question = { id: string; question: string; options: string[] };
export type StepGuidance = {
  overview: string;
  concepts: { term: string; explanation: string }[];
  actions: { title: string; instruction: string; code?: string | null; codeExplanation?: string | null }[];
  check: string;
};
export type Step = {
  index: number;
  title: string;
  instruction: string;
  targetFile?: string;
  expectedOutcome: string;
  hint?: string;
  guidance?: StepGuidance;
};
export type FileEntry = {
  id: string;
  path: string;
  content: string;
  isDirectory: boolean;
  language?: string;
};
export type Message = { id: string; role: string; content: string };
export type SelectedCode = { path: string; code: string };
export type Project = {
  id: string;
  title: string;
  topic: string;
  language: string;
  state: string;
  currentStepIndex: number;
  updatedAt: string;
  curriculumPlan?: { overview: string; steps: Step[] };
  clarificationData?: { questions: Question[] };
  files?: FileEntry[];
  messages?: Message[];
};
const base = import.meta.env.VITE_API_BASE_URL || "/api/v1";
const sessionExpiredMessage = "Your session has expired. Please sign in again.";

function checkSession(response: Response, token?: string) {
  if (response.status === 401 && token) {
    window.dispatchEvent(new CustomEvent("cosmium-session-expired", { detail: { token } }));
    throw new Error(sessionExpiredMessage);
  }
}
export async function api<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  checkSession(response, token);
  if (!response.ok)
    throw new Error(data.message || `Request failed (${response.status})`);
  return data.data as T;
}
export async function streamHelp(
  projectId: string,
  token: string,
  body: unknown,
  onToken: (text: string) => void,
) {
  const response = await fetch(`${base}/projects/${projectId}/ai/stuck`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  checkSession(response, token);
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Could not connect to your mentor");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done }).replace(/\r\n/g, "\n");
    let split;
    while ((split = buffer.indexOf("\n\n")) !== -1) {
      const event = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);
      const name = event.match(/^event: (.+)$/m)?.[1];
      const payload = event.match(/^data: (.+)$/m)?.[1];
      if (!payload) continue;
      const data = JSON.parse(payload);
      if (name === "token") onToken(data.token);
      if (name === "error")
        throw new Error(data.message || "Unable to get help");
    }
    if (done) break;
  }
}
