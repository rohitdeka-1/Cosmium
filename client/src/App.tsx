import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
} from "react";
import { ChevronRight, Menu, X } from "lucide-react";
import AuthPage from "./components/AuthPage";
import Sidebar from "./components/Sidebar";
import HomePage from "./components/HomePage";
import ClarifyPage from "./components/ClarifyPage";
import WorkspacePage from "./components/WorkspacePage";
import HelpDrawer from "./components/HelpDrawer";
import { getError, initials } from "./components/Shared";
import ProjectWalkthrough from "./ProjectWalkthrough";
import { useWorkspaceFiles } from "./hooks/useWorkspaceFiles";
import {
  api,
  streamHelp,
  type Message,
  type Project,
  type Question,
  type User,
} from "./api";

type Session = { token: string; user: User };
type View = "home" | "clarify" | "intro" | "workspace";
export default function App() {
  const [session, setSession] = useState<Session | null>(() => {
    try {
      return JSON.parse(localStorage.getItem("cosmium-session") || "null");
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [view, setView] = useState<View>("home");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lessonWidth, setLessonWidth] = useState(310);
  const workspaceGridRef = useRef<HTMLDivElement>(null);
  function resizeLesson(width: number) {
    const available = workspaceGridRef.current?.clientWidth ?? 1000;
    setLessonWidth(
      Math.max(260, Math.min(width, 650, Math.max(260, available - 470))),
    );
  }
  function dragLesson(e: PointerEvent<HTMLDivElement>) {
    if (e.buttons !== 1) return;
    const bounds = workspaceGridRef.current?.getBoundingClientRect();
    if (bounds) resizeLesson(bounds.right - e.clientX);
  }
  const [isFullscreen, setIsFullscreen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const syncFullscreen = () =>
      setIsFullscreen(document.fullscreenElement === workspaceRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () =>
      document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === workspaceRef.current)
        await document.exitFullscreen();
      else if (workspaceRef.current)
        await workspaceRef.current.requestFullscreen();
    } catch {
      setError("Full screen is not available in this browser.");
    }
  }
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpText, setHelpText] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [asking, setAsking] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const token = session?.token || "";
  const {
    files,
    setFiles,
    activePath,
    draft,
    saveState,
    loadFiles,
    edit,
    flush,
    selectFile,
  } = useWorkspaceFiles(project?.id, token, setError);
  const refreshProjects = useCallback(async () => {
    if (!token) return;
    try {
      setProjects(await api<Project[]>("/projects", token));
    } catch (e) {
      setError(getError(e));
    }
  }, [token]);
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
      setSession(result);
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
    }
  }
  function loadWorkspace(p: Project) {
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
        const existing = p.clarificationData?.questions;
        if (existing?.length) setQuestions(existing);
        else {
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
      setView("home");
      setProject(null);
      setError("");
      await refreshProjects();
    } catch {
      /* keep workspace open */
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
  async function ask(e: FormEvent) {
    e.preventDefault();
    if (!project || asking || !helpText.trim()) return;
    const question = helpText.trim();
    setHelpText("");
    setError("");
    setAsking(true);
    try {
      await flush();
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "USER", content: question },
        { id: "stream", role: "ASSISTANT", content: "" },
      ]);
      await streamHelp(
        project.id,
        token,
        { question, activeFilePath: activePath },
        (chunk) =>
          setMessages((prev) =>
            prev.map((m) =>
              m.id === "stream" ? { ...m, content: m.content + chunk } : m,
            ),
          ),
      );
      setMessages((prev) =>
        prev.map((m) =>
          m.id === "stream" ? { ...m, id: crypto.randomUUID() } : m,
        ),
      );
    } catch (e) {
      setMessages((prev) => prev.filter((m) => m.id !== "stream" || m.content));
      setError(getError(e));
    } finally {
      setAsking(false);
    }
  }
  const step = project?.curriculumPlan?.steps?.[project.currentStepIndex];
  const steps = project?.curriculumPlan?.steps || [];
  if (!session)
    return (
      <AuthPage
        authMode={authMode}
        setAuthMode={setAuthMode}
        setError={setError}
        error={error}
        loading={loading}
        auth={auth}
      />
    );
  return (
    <div className="app-shell" ref={workspaceRef}>
      <button
        className="mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle navigation"
      >
        <Menu size={21} />
      </button>
      <Sidebar
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        view={view}
        projects={projects}
        project={project}
        session={session}
        goHome={goHome}
        openProject={openProject}
        logout={logout}
      />
      <main className="main">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>YOUR WORKSPACE</span>
            <ChevronRight size={14} />
            <strong>
              {view === "home"
                ? "Overview"
                : view === "clarify"
                  ? "New learning path"
                  : view === "intro"
                    ? "Project tour"
                    : project?.title}
            </strong>
          </div>
          <div className="top-actions">
            <span className="top-status">
              <span /> YOUR LEARNING SPACE
            </span>
            <span className="avatar avatar-small">
              {initials(session.user.name)}
            </span>
          </div>
        </header>
        {error && (
          <div className="global-error" role="alert">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}
        {view === "home" && (
          <HomePage
            session={session}
            topic={topic}
            setTopic={setTopic}
            loading={loading}
            startProject={startProject}
            projects={projects}
            openProject={openProject}
          />
        )}
        {view === "clarify" && project && (
          <ClarifyPage
            project={project}
            goHome={goHome}
            questions={questions}
            answers={answers}
            setAnswers={setAnswers}
            loading={loading}
            setup={setup}
          />
        )}
        {view === "intro" && project && (
          <ProjectWalkthrough
            key={project.id}
            project={project}
            token={token}
            onBack={() => void goHome()}
            onStart={() => {
              try {
                localStorage.setItem(
                  `cosmium-tour-${session.user.id}-${project.id}`,
                  "seen",
                );
              } catch {
                /* Continue even when storage is unavailable. */
              }
              setView("workspace");
              window.scrollTo(0, 0);
            }}
          />
        )}
        {view === "workspace" && project && (
          <WorkspacePage
            project={project}
            goHome={goHome}
            saveState={saveState}
            flush={flush}
            files={files}
            setProject={setProject}
            setView={setView}
            isFullscreen={isFullscreen}
            toggleFullscreen={toggleFullscreen}
            setHelpOpen={setHelpOpen}
            workspaceGridRef={workspaceGridRef}
            lessonWidth={lessonWidth}
            setFiles={setFiles}
            token={token}
            setError={setError}
            activePath={activePath}
            selectFile={selectFile}
            draft={draft}
            edit={edit}
            dragLesson={dragLesson}
            resizeLesson={resizeLesson}
            steps={steps}
            step={step}
            hintOpen={hintOpen}
            setHintOpen={setHintOpen}
            loading={loading}
            nextStep={nextStep}
          />
        )}
        {helpOpen && project && (
          <HelpDrawer
            setHelpOpen={setHelpOpen}
            messages={messages}
            asking={asking}
            ask={ask}
            helpText={helpText}
            setHelpText={setHelpText}
          />
        )}
      </main>
    </div>
  );
}
