import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { api, type Project, type Question, type User } from "../api";
import { getError } from "../components/Shared";
import { useWorkspaceFiles } from "./useWorkspaceFiles";
import { useWorkspaceLayout } from "./useWorkspaceLayout";
import { useProjectHelp } from "./useProjectHelp";

type Session = { token: string; user: User };
type View = "home" | "clarify" | "intro" | "workspace" | "pricing";

export function useAppController() {
  const [session, setSession] = useState<Session | null>(() => {
    try {
      return JSON.parse(localStorage.getItem("cosmium-session") || "null");
    } catch {
      return null;
    }
  });
  const expiredUserId = useRef<string | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">(() => new URLSearchParams(window.location.search).get("mode") === "login" ? "login" : "register");
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [view, setView] = useState<View>("home");
  const [loading, setLoading] = useState(false);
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
  useEffect(() => {
    const handleExpired = (event: Event) => {
      const expiredToken = (event as CustomEvent<{ token: string }>).detail?.token;
      if (!session || expiredToken !== session.token) return;
      expiredUserId.current = session.user.id;
      setSession(null);
      setAuthMode("login");
      setError("Your session has expired. Please sign in again.");
    };
    window.addEventListener("cosmium-session-expired", handleExpired);
    return () => window.removeEventListener("cosmium-session-expired", handleExpired);
  }, [session]);
  useEffect(() => {
    if (session) {
      localStorage.setItem("cosmium-session", JSON.stringify(session));
      void refreshProjects();
    } else localStorage.removeItem("cosmium-session");
  }, [session, refreshProjects]);
  async function logout() {
    try {
      if (view === "workspace") await flush();
      setSession(null);
      setProject(null);
      setProjects([]);
      setView("home");
      setError("");
    } catch {
      /* preserve the workspace if saving fails */
    }
  }
  async function auth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const data = new FormData(e.currentTarget);
    try {
      const result = await api<Session>(
        `/auth/${authMode}`,
        undefined,
        "POST",
        {
          ...(authMode === "register" ? { name: data.get("name") } : {}),
          email: data.get("email"),
          password: data.get("password"),
        },
      );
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
      setSession(result);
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
  async function startProject(e?: FormEvent) {
    e?.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    setError("");
    try {
      const p = await api<Project>("/projects", token, "POST", {
        topic: topic.trim(),
      });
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
    }
  }
  async function setup() {
    if (!project || questions.some((q) => !answers[q.id]?.trim())) return;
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
      await refreshProjects();
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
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
    openProject,
    startProject,
    setup,
    goHome,
    goPricing,
    nextStep,
    step,
    steps,
  };
}
