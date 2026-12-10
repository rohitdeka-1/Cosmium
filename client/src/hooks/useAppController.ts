import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api, logoutSession, type Project, type Question, type User } from "../api";
import { getError } from "../components/Shared";
import { useWorkspaceFiles } from "./useWorkspaceFiles";
import { useWorkspaceLayout } from "./useWorkspaceLayout";
import { useProjectHelp } from "./useProjectHelp";

export type ProjectAttachment =
  | { type: "DOCUMENT"; title: string; content?: string; pdfBase64?: string }
  | { type: "GITHUB_REPO"; repoUrl: string };

type Session = { token: string; user: User };
type View = "home" | "clarify" | "intro" | "workspace" | "pricing" | "admin";

export function useAppController() {
  const [session, setSession] = useState<Session | null>(() => {
    try {
      return JSON.parse(localStorage.getItem("cosmium-session") || "null");
    } catch {
      return null;
    }
  });
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const expiredUserId = useRef<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">(() => new URLSearchParams(window.location.search).get("mode") === "login" ? "login" : "register");
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [view, setView] = useState<View>(() =>
    sessionStorage.getItem("cosmium-open-pricing") === "true" ? "pricing" : "home",
  );
  const [loading, setLoading] = useState(false);
  const [creationStage, setCreationStage] = useState<"questions" | "workspace" | null>(null);
  const creationInFlight = useRef(false);
  const [error, setError] = useState("");
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const {
    lessonWidth,
    workspaceGridRef,
    resizeLesson,
    dragLesson,
    isFullscreen,
    workspaceRef,
    toggleFullscreen,
  } = useWorkspaceLayout(setError);
  const [hintOpen, setHintOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const token = session?.token || "";
  useEffect(() => {
    if (session && view === "pricing") sessionStorage.removeItem("cosmium-open-pricing");
  }, [session, view]);
  const {
    files,
    setFiles,
    activePath,
    openPaths,
    closeFile,
    draft,
    saveState,
    loadFiles,
    edit,
    flush,
    selectFile,
  } = useWorkspaceFiles(project?.id, token, setError);
  const {
    helpOpen,
    setHelpOpen,
    helpText,
    setHelpText,
    messages,
    setMessages,
    asking,
    ask,
    selectedCode,
    setSelectedCode,
    askAboutSelection,
  } = useProjectHelp(project, token, activePath, flush, setError);
  const refreshProjects = useCallback(async () => {
    if (!token) return;
    try {
      setProjects(await api<Project[]>("/projects", token));
    } catch (e) {
      setError(getError(e));
    }
  }, [token]);
  const refreshUserCredits = useCallback(async () => {
    if (!token) return;
    try {
      const freshUser = await api<User>("/auth/me", token);
      setSession((current) => {
        if (!current) return current;
        const updated = { ...current, user: freshUser };
        sessionRef.current = updated;
        return updated;
      });
    } catch {
      /* ignore background credit refresh failures */
    }
  }, [token]);
  useEffect(() => {
    if (view === "workspace") {
      void refreshUserCredits();
    }
  }, [view, refreshUserCredits]);
  const wasAsking = useRef(false);
  useEffect(() => {
    if (wasAsking.current && !asking) {
      void refreshUserCredits();
    }
    wasAsking.current = asking;
  }, [asking, refreshUserCredits]);
  useEffect(() => {
    const handleExpired = (event: Event) => {
      const expiredToken = (event as CustomEvent<{ token: string }>).detail?.token;
      const current = sessionRef.current;
      if (!current || expiredToken !== current.token) return;
      expiredUserId.current = current.user.id;
      sessionRef.current = null;
      localStorage.removeItem("cosmium-session");
      setSession(null);
      setAuthMode("login");
      setError("Your session has expired. Please sign in again.");
    };
    const handleRefreshed = (event: Event) => {
      const { previousToken, session: refreshed } = (event as CustomEvent<{
        previousToken: string; session: Session;
      }>).detail;
      if (sessionRef.current?.token !== previousToken) return;
      sessionRef.current = refreshed;
      setSession((current) => current?.token === previousToken ? refreshed : current);
    };
    window.addEventListener("cosmium-session-expired", handleExpired);
    window.addEventListener("cosmium-session-refreshed", handleRefreshed);
    return () => {
      window.removeEventListener("cosmium-session-expired", handleExpired);
      window.removeEventListener("cosmium-session-refreshed", handleRefreshed);
    };
  }, [session]);
  useEffect(() => {
    if (session) {
      localStorage.setItem("cosmium-session", JSON.stringify(session));
      void refreshProjects();
    } else localStorage.removeItem("cosmium-session");
  }, [session, refreshProjects]);
  useEffect(() => {
    if (!session) return;
    const userId = session.user.id;
    let cancelled = false;
    void api<User>("/auth/me", session.token).then((user) => {
      if (cancelled) return;
      setSession((current) => current?.user.id === userId ? { ...current, user } : current);
    }).catch(() => { /* Existing session expiry handling remains in the API client. */ });
    return () => { cancelled = true; };
  }, [session?.user.id, session?.token]);
  async function logout() {
    try {
      if (view === "workspace") await flush();
      await logoutSession(sessionRef.current?.token);
      sessionRef.current = null;
      localStorage.removeItem("cosmium-session");
      setSession(null);
      setProject(null);
      setProjects([]);
      setView("home");
      setError("");
    } catch {
      /* preserve the workspace if saving fails */
    }
  }
  const completeAuthSession = useCallback((result: Session, redirectAdmin = false) => {
    if (expiredUserId.current && expiredUserId.current !== result.user.id) {
      setProject(null);
      setProjects([]);
      setView("home");
      loadFiles([]);
      setHelpOpen(false);
      setMessages([]);
      setSelectedCode(null);
    }
    expiredUserId.current = null;
    setPendingVerificationEmail(null);
    sessionRef.current = result;
    localStorage.setItem("cosmium-session", JSON.stringify(result));
    setSession(result);
    if (sessionStorage.getItem("cosmium-open-pricing") === "true") {
      setView("pricing");
      sessionStorage.removeItem("cosmium-open-pricing");
    }
    if (redirectAdmin && result.user.role === "ADMIN") window.location.assign("/admin");
  }, [loadFiles]);

  const refreshSessionUser = useCallback(async () => {
    const current = sessionRef.current;
    if (!current?.token) return;
    const freshUser = await api<User>("/auth/me", current.token);
    const updated = { ...current, user: freshUser };
    sessionRef.current = updated;
    localStorage.setItem("cosmium-session", JSON.stringify(updated));
    setSession(updated);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyToken = params.get("verifyToken");
    const paymentOrderId = params.get("paymentOrderId");
    if (!verifyToken && !paymentOrderId) return;

    if (verifyToken) {
      params.delete("verifyToken");
      const nextSearch = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`,
      );
      setError("");
      setLoading(true);
      void api<Session>("/auth/verify-email", undefined, "POST", { token: verifyToken })
        .then((result) => completeAuthSession(result))
        .catch((e) => setError(getError(e)))
        .finally(() => setLoading(false));
      return;
    }

    if (paymentOrderId && sessionRef.current?.token) {
      params.delete("paymentOrderId");
      const nextSearch = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`,
      );
      setError("");
      void api<{ status: string }>("/payments/verify", sessionRef.current.token, "POST", {
        orderId: paymentOrderId,
      })
        .then(() => refreshSessionUser())
        .catch((e) => setError(getError(e)));
    }
  }, [completeAuthSession, refreshSessionUser]);

  async function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const data = new FormData(e.currentTarget);
    try {
      const result = await api<Session & { requiresVerification?: boolean; email?: string }>(
        `/auth/${authMode}`,
        undefined,
        "POST",
        {
          ...(authMode === "register"
            ? {
                name: data.get("name"),
                termsAccepted: data.get("termsAccepted") === "on",
              }
            : {}),
          email: data.get("email"),
          password: data.get("password"),
        },
      );
      if (result.requiresVerification && result.email) {
        setPendingVerificationEmail(result.email);
        return;
      }
      completeAuthSession(result, authMode === "login");
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
    }
  }
  async function resendVerification() {
    if (!pendingVerificationEmail) return;
    setError("");
    setLoading(true);
    try {
      await api("/auth/resend-verification", undefined, "POST", {
        email: pendingVerificationEmail,
      });
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
    }
  }
  function loadWorkspace(p: Project) {
    setSelectedCode(null);
    setProject(p);
    loadFiles(p.files || []);
    setMessages(
      (p.messages || []).filter(
        (m) => m.role === "USER" || m.role === "ASSISTANT",
      ),
    );
    setHelpOpen(false);
    setHintOpen(false);
    try {
      setView(
        localStorage.getItem(`cosmium-tour-${session?.user.id}-${p.id}`)
          ? "workspace"
          : "intro",
      );
    } catch {
      setView("intro");
    }
  }
  async function openProject(id: string) {
    setLoading(true);
    setError("");
    setSidebarOpen(false);
    try {
      if (view === "workspace") await flush();
      const p = await api<Project>(`/projects/${id}`, token);
      if (p.curriculumPlan?.steps?.length) loadWorkspace(p);
      else {
        setProject(p);
        {
          const result = await api<{ questions: Question[] }>(
            `/projects/${id}/ai/clarify`,
            token,
            "POST",
            {},
          );
          setQuestions(result.questions);
        }
        setAnswers({});
        setView("clarify");
      }
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
    }
  }
  async function deleteProject(id: string): Promise<boolean> {
    setError("");
    try {
      await api(`/projects/${id}`, token, "DELETE");
      setProjects((current) => current.filter((item) => item.id !== id));
      return true;
    } catch (e) {
      setError(getError(e));
      return false;
    }
  }
  async function startProject(e?: FormEvent, attachment?: ProjectAttachment | null) {
    e?.preventDefault();
    if (!topic.trim() || creationInFlight.current) return;
    creationInFlight.current = true;
    setCreationStage("questions");
    setLoading(true);
    setError("");
    try {
      const p = await api<Project>("/projects", token, "POST", {
        topic: topic.trim(),
      });
      if (attachment) {
        if (attachment.type === "DOCUMENT") {
          await api("/rag/documents", token, "POST", {
            projectId: p.id,
            title: attachment.title,
            ...(attachment.pdfBase64
              ? { pdfBase64: attachment.pdfBase64 }
              : { content: attachment.content }),
          });
        } else {
          await api("/rag/github", token, "POST", {
            projectId: p.id,
            repoUrl: attachment.repoUrl,
          });
        }
      }
      setProject(p);
      await refreshProjects();
      const result = await api<{ questions: Question[] }>(
        `/projects/${p.id}/ai/clarify`,
        token,
        "POST",
        {},
      );
      setQuestions(result.questions);
      setAnswers({});
      setView("clarify");
      setTopic("");
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
      setCreationStage(null);
      creationInFlight.current = false;
    }
  }
  async function setup() {
    if (!project || creationInFlight.current || questions.some((q) => !answers[q.id]?.trim())) return;
    creationInFlight.current = true;
    setCreationStage("workspace");
    setLoading(true);
    setError("");
    try {
      await api(`/projects/${project.id}/ai/setup`, token, "POST", {
        answers: questions.map((q) => ({
          questionId: q.id,
          question: q.question,
          answer: answers[q.id],
        })),
      });
      const p = await api<Project>(`/projects/${project.id}`, token);
      loadWorkspace(p);
      await Promise.all([refreshProjects(), refreshUserCredits()]);
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
      setCreationStage(null);
      creationInFlight.current = false;
    }
  }
  async function goHome() {
    try {
      if (view === "workspace") await flush();
      setSidebarOpen(false);
      setView("home");
      setProject(null);
      setError("");
      await refreshProjects();
    } catch {
      /* keep workspace open */
    }
  }
  async function updateProfile(name: string) {
    if (!session) return;
    const user = await api<User>("/auth/me", session.token, "PATCH", { name });
    setSession((current) => {
      if (!current || current.user.id !== user.id) return current;
      const updated = { ...current, user };
      sessionRef.current = updated;
      localStorage.setItem("cosmium-session", JSON.stringify(updated));
      return updated;
    });
  }
  async function goAdmin() {
    if (session?.user.role !== "ADMIN") return;
    try {
      if (view === "workspace") await flush();
      setSidebarOpen(false);
      setError("");
      window.location.assign("/admin");
    } catch {
      /* Keep the workspace open if saving fails. */
    }
  }
  async function goPricing() {
    try {
      if (view === "workspace") await flush();
      setSidebarOpen(false);
      setError("");
      setView("pricing");
    } catch {
      /* Keep the workspace open if the current file could not be saved. */
    }
  }
  async function nextStep() {
    if (!project?.curriculumPlan) return;
    setLoading(true);
    setError("");
    try {
      await flush();
      const isLast =
        project.currentStepIndex >= project.curriculumPlan.steps.length - 1;
      const state = isLast ? "COMPLETED" : "GUIDED_STEP";
      const updated = await api<Project>(
        `/projects/${project.id}/state`,
        token,
        "PATCH",
        {
          state,
          ...(isLast ? {} : { currentStepIndex: project.currentStepIndex + 1 }),
        },
      );
      setProject({ ...project, ...updated });
      setHintOpen(false);
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
    }
  }
  const step = project?.curriculumPlan?.steps?.[project.currentStepIndex];
  const steps = project?.curriculumPlan?.steps || [];
  return {
    session,
    authMode,
    setAuthMode,
    projects,
    project,
    setProject,
    view,
    setView,
    loading,
    creationStage,
    error,
    setError,
    topic,
    setTopic,
    questions,
    answers,
    setAnswers,
    lessonWidth,
    workspaceGridRef,
    resizeLesson,
    dragLesson,
    isFullscreen,
    workspaceRef,
    toggleFullscreen,
    helpOpen,
    setHelpOpen,
    helpText,
    setHelpText,
    messages,
    asking,
    ask,
    selectedCode,
    setSelectedCode,
    askAboutSelection,
    hintOpen,
    setHintOpen,
    sidebarOpen,
    setSidebarOpen,
    token,
    files,
    setFiles,
    activePath,
    openPaths,
    closeFile,
    draft,
    saveState,
    edit,
    flush,
    selectFile,
    logout,
    auth,
    pendingVerificationEmail,
    setPendingVerificationEmail,
    resendVerification,
    openProject,
    deleteProject,
    startProject,
    setup,
    goHome,
    goPricing,
    goAdmin,
    refreshSessionUser,
    updateProfile,
    nextStep,
    step,
    steps,
  };
}
