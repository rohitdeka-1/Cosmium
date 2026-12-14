export type PlanTier = "FREE" | "LEARNER" | "SCHOLAR" | "MASTER";
export type SubscriptionPlan = { tier: PlanTier; name: string; description: string; priceInr: number; creditsAllowance: number; periodLabel: string; features: string[]; exampleNote: string; isFeatured: boolean; isActive: boolean; sortOrder: number };
export type User = { id: string; name: string; email: string; role?: "ADMIN" | "STUDENT"; plan?: PlanTier; creditsBalance?: number };
export type CreditTransaction = { id: string; amount: number; balanceAfter: number; reason: string; projectId?: string | null; createdAt: string };
export type CreditUsage = {
  plan: PlanTier;
  creditsBalance: number;
  creditsResetAt: string | null;
  costs: { tutorialSetup: number; mentorQuestion: number };
  transactions: CreditTransaction[];
};
export type Question = { id: string; question: string; options: string[] };
export type StepGuidance = {
  overview: string;
  article?: { headline: string; sections: { heading: string; body: string }[] } | null;
  concepts: { term: string; explanation: string }[];
  actions: { title: string; instruction: string; code?: string | null; codeExplanation?: string | null; codeBreakdown?: { fragment: string; explanation: string }[] }[];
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
  lessonTitles?: string[];
  curriculumPlan?: { overview: string; steps: Step[] };
  clarificationData?: { questions: Question[] };
  files?: FileEntry[];
  messages?: Message[];
};
const base = import.meta.env.VITE_API_BASE_URL || "/api/v1";
const sessionExpiredMessage = "Your session has expired. Please sign in again.";

type StoredSession = { token: string; user: User };
const sessionKey = "cosmium-session";
let refreshInFlight: { token: string; promise: Promise<string> } | null = null;
// Calls already in progress may still hold an access token that was rotated.
const renewedTokens = new Map<string, string>();

export function readSession(): StoredSession | null {
  try {
    return JSON.parse(localStorage.getItem(sessionKey) || "null");
  } catch {
    return null;
  }
}

function currentToken(token: string): string {
  let current = token;
  while (renewedTokens.has(current)) current = renewedTokens.get(current)!;
  return current;
}

async function renewSession(token: string): Promise<string> {
  const latest = currentToken(token);
  if (latest !== token) return latest;
  if (refreshInFlight?.token === token) return refreshInFlight.promise;
  const session = readSession();
  if (!session || session.token !== token) {
    window.dispatchEvent(new CustomEvent("cosmium-session-expired", { detail: { token } }));
    throw new Error(sessionExpiredMessage);
  }
  const promise = (async () => {
    const response = await fetch(`${base}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "Cosmium",
      },
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) {
        window.dispatchEvent(new CustomEvent("cosmium-session-expired", { detail: { token } }));
        throw new Error(sessionExpiredMessage);
      }
      throw new Error(data.message || "Could not refresh your session. Please try again.");
    }
    if (!data.data?.token) {
      throw new Error("Could not refresh your session. Please try again.");
    }
    // Do not overwrite a logout or a different login that happened during refresh.
    const current = readSession();
    if (!current || current.token !== token) {
      throw new Error("Your session changed. Please try again.");
    }
    const updated = { ...current, token: data.data.token };
    localStorage.setItem(sessionKey, JSON.stringify(updated));
    renewedTokens.set(token, updated.token);
    window.dispatchEvent(new CustomEvent("cosmium-session-refreshed", { detail: { previousToken: token, session: updated } }));
    return updated.token as string;
  })();
  refreshInFlight = { token, promise };
  try {
    return await promise;
  } finally {
    if (refreshInFlight?.promise === promise) refreshInFlight = null;
  }
}

async function authenticatedFetch(path: string, options: RequestInit, token?: string): Promise<Response> {
  const send = (accessToken?: string) => fetch(`${base}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...options.headers,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  });
  const accessToken = token ? currentToken(token) : undefined;
  let response = await send(accessToken);
  if (response.status === 401 && accessToken) {
    const renewed = await renewSession(accessToken);
    response = await send(renewed);
    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent("cosmium-session-expired", { detail: { token: renewed } }));
      throw new Error(sessionExpiredMessage);
    }
  }
  return response;
}

export async function api<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await authenticatedFetch(path, {
    method,
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal,
  }, token);
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.message || `Request failed (${response.status})`);
  return data.data as T;
}

export async function logoutSession(token?: string): Promise<void> {
  if (!token) return;
  await fetch(`${base}/auth/logout`, {
    method: "POST",
    credentials: "include",
    headers: {
      Authorization: `Bearer ${token}`,
      "X-Requested-With": "Cosmium",
    },
  }).catch(() => undefined);
}
export async function streamHelp(
  projectId: string,
  token: string,
  body: unknown,
  onToken: (text: string) => void,
) {
  const response = await authenticatedFetch(`/projects/${projectId}/ai/stuck`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, token);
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
