import DashboardWeather from "./DashboardWeather";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, FolderGit2, Lock, ArrowUp, BookOpen, Code2, Folder, Home, Menu, Pin, Settings, Sparkles, Trash2, UserRound, X } from "lucide-react";
import { streamHelp, type Project, type User } from "../api";
import { getError, Spinner } from "./Shared";

import type { ProjectAttachment } from "../hooks/useAppController";

const readFileAsBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

const destinations = [
  ["Home", Home], ["Learn", BookOpen], ["Practice", Code2], ["AI Guide", Sparkles], ["Projects", Folder],
] as const;
type Destination = typeof destinations[number][0];
type Props = {
  user: User; token?: string; projects: Project[]; topic: string; setTopic: (value: string) => void;
  loading?: boolean; goPricing?: () => void; startProject?: (event?: FormEvent, attachment?: ProjectAttachment | null) => Promise<void>;
  openProject?: (id: string) => Promise<void>; deleteProject?: (id: string) => Promise<boolean>;
  onAccount?: (section: "account" | "notifications") => void; onLogout?: () => Promise<void>;
};

export default function HomePage({ user, token, projects, topic, setTopic, loading, startProject,
  openProject, deleteProject, onAccount, onLogout, goPricing }: Props) {
  const [attachment, setAttachment] = useState<ProjectAttachment | null>(null);
  const [showGithubInput, setShowGithubInput] = useState(false);
  const [githubUrl, setGithubUrl] = useState("");

  const isAdmin = user.role === "ADMIN";
  const canUseDocs =
    isAdmin || user.plan === "SCHOLAR" || user.plan === "MASTER";
  const canUseGithub = isAdmin || user.plan === "MASTER";

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const title = file.name.replace(/\.[^.]+$/, "") || file.name;
    if (file.name.toLowerCase().endsWith(".pdf")) {
      const pdfBase64 = await readFileAsBase64(file);
      setAttachment({ type: "DOCUMENT", title, pdfBase64 });
    } else {
      const content = await file.text();
      setAttachment({ type: "DOCUMENT", title, content });
    }
    setShowGithubInput(false);
    if (!topic.trim()) {
      setTopic(`Teach me the concepts in ${title}`);
    }
  }

  function handleAttachGithub() {
    const url = githubUrl.trim();
    if (!url) return;
    setAttachment({ type: "GITHUB_REPO", repoUrl: url });
    setShowGithubInput(false);
    if (!topic.trim()) {
      const repoName = url.replace(/\/+$/, "").split("/").slice(-2).join("/");
      setTopic(`Explain how ${repoName} works step by step`);
    }
  }

  const [page, setPage] = useState<Destination>("Home");
  const [pinned, setPinned] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [notice, setNotice] = useState("");
  const [reply, setReply] = useState("");
  const [asking, setAsking] = useState(false);
  const [context, setContext] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const caretMeasure = useRef<HTMLSpanElement>(null);
  function syncCaret(field: HTMLInputElement) {
    const measure = caretMeasure.current;
    if (!measure) return;
    const position = field.selectionDirection === "backward" ? field.selectionStart : field.selectionEnd;
    measure.textContent = field.value.slice(0, position ?? field.value.length);
    const x = measure.getBoundingClientRect().width - field.scrollLeft;
    field.parentElement?.style.setProperty("--caret-x", x + "px");
  }
  useEffect(() => {
    function measureSelection() {
      const field = input.current;
      if (field && document.activeElement === field) syncCaret(field);
    }
    document.addEventListener("selectionchange", measureSelection);
    window.addEventListener("resize", measureSelection);
    document.fonts.addEventListener("loadingdone", measureSelection);
    return () => {
      document.removeEventListener("selectionchange", measureSelection);
      window.removeEventListener("resize", measureSelection);
      document.fonts.removeEventListener("loadingdone", measureSelection);
    };
  }, []);
  const profile = useRef<HTMLDivElement>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  const promptPage = page !== "Projects" && page !== "Practice";

  const home = page === "Home";
  const typing = home && topic.length > 0;
  const [dismissed, setDismissed] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const entries = projects.flatMap(p => [
    { title: p.title, kind: "Project", projectId: p.id },
    ...(p.lessonTitles ?? p.curriculumPlan?.steps.map(step => step.title) ?? [])
      .map(title => ({ title, kind: "Lesson", projectId: p.id })),
  ]);
  const starters = ["Build a website", "Build a guessing game", "Build my first loop"].map(title =>
    ({ title, kind: "Starter idea", projectId: "" }));
  const matches = (entries.length ? entries : starters)
    .filter(item => item.title.toLowerCase().includes(topic.trim().toLowerCase())).slice(0, 6);
  const expanded = typing && !dismissed;

  function choose(item: typeof starters[number]) {
    setDismissed(true);
    setHighlight(-1);
    if (item.kind === "Project" && openProject) { void openProject(item.projectId); return; }
    setTopic(item.title);
    setContext(item.projectId);
    navigate(item.kind === "Lesson" ? "AI Guide" : "Learn");
  }

  function navigate(next: Destination) {
    setMobile(false);
    setPage(next);
    setHighlight(-1);
    setDismissed(false);
    setNotice("");
    if (next !== "Practice" && next !== "Projects") requestAnimationFrame(() => input.current?.focus());
    else requestAnimationFrame(() => document.getElementById("dash-title")?.focus());
  }
  function account(section: "account" | "notifications") {
    profile.current?.hidePopover();
    setMobile(false);
    if (onAccount) onAccount(section);
    else setNotice("Sign in to manage your profile and settings.");
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!topic.trim() || asking || loading) return;
    setDismissed(true);
    if (!token) { setNotice("Sign in to use the AI Guide with your project."); return; }
    if (page === "Learn") { await startProject?.(event, attachment); return; }
    setPage("AI Guide");
    const id = context || (projects.length === 1 ? projects[0].id : "");
    if (!id) {
      setNotice(projects.length ? "Choose the project your question is about, then send it." : "The AI Guide needs a project. Open Learn to start one.");
      return;
    }
    setAsking(true);
    setNotice("");
    setReply("");
    try {
      await streamHelp(id, token, { question: topic.trim() }, chunk => setReply(previous => previous + chunk));
    } catch (error) { setNotice(getError(error)); }
    finally { setAsking(false); }
  }
  return <div className={`dash ${home ? "dash-home" : ""} ${typing ? "dash-typing" : ""}`}>
    {home && <DashboardWeather/>}
    <button ref={mobileToggle} className="dash-mobile" aria-label="Toggle navigation" aria-controls="dash-rail" aria-expanded={mobile}
      onClick={() => setMobile(!mobile)}><Menu size={20}/></button>
    {mobile && <button className="dash-scrim" aria-label="Close navigation" onClick={() => {setMobile(false); mobileToggle.current?.focus();}}/>}
    <aside id="dash-rail" className={`dash-rail ${pinned ? "pinned" : ""} ${mobile ? "open" : ""}`}
      onKeyDown={e => { if (e.key === "Escape" && mobile) { setMobile(false); mobileToggle.current?.focus(); } }}>
      <button className="dash-pin" aria-pressed={pinned} onClick={() => setPinned(!pinned)}><Pin size={18}/><span>{pinned ? "Unpin sidebar" : "Pin sidebar"}</span></button>
      <button className="dash-close" onClick={() => {setMobile(false); mobileToggle.current?.focus();}}><X size={18}/><span>Close navigation</span></button>
      <nav aria-label="Workspace">{destinations.map(([label, Icon]) => <button key={label} aria-current={page === label ? "page" : undefined}
        onClick={() => navigate(label)}><Icon size={19}/><span>{label}</span></button>)}</nav>
      <button className="dash-settings" onClick={() => account("notifications")}><Settings size={19}/><span>Settings</span></button>
    </aside>
    <button className="dash-avatar" aria-label={`Open account menu for ${user.name}`} popoverTarget="dash-account"><UserRound size={21} aria-hidden="true"/></button>
    <div id="dash-account" popover="auto" ref={profile} className="dash-account">
      <button onClick={() => account("account")}>Profile</button><button onClick={() => account("notifications")}>Settings</button>
      <button onClick={() => { profile.current?.hidePopover(); if (onLogout) void onLogout(); else location.assign("/workspace?mode=login"); }}>Log out</button>
    </div>
    <main className="dash-center">
      {home ? <header className="dash-intro">
        <h1 tabIndex={-1} id="dash-title">Cosmium</h1>
        <p>What will you build today?</p>
      </header> : <h1 tabIndex={-1} id="dash-title">{page}</h1>}
      {promptPage ? <>
        {page === "AI Guide" && projects.length > 0 && <select aria-label="Project for AI Guide" value={context || (projects.length === 1 ? projects[0].id : "")}
          disabled={asking} onChange={e => { setContext(e.target.value); setReply(""); setNotice(""); }}>
          <option value="">Choose a project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select>}
        <form className="dash-search" onSubmit={submit}>
          <div className="dash-field">
            {!topic && <div className="dash-placeholder" aria-hidden="true">Let's make <i className="dash-light"><b/></i><span className="dash-phrases">
              {["a game","a website","your first loop"].map(phrase => <span key={phrase}>{phrase}</span>)}</span></div>}
            <span ref={caretMeasure} className="dash-measure" aria-hidden="true"/>
            {topic && <i className="dash-typing-light" aria-hidden="true"/>}
            <input onFocus={e => syncCaret(e.currentTarget)} onSelect={e => syncCaret(e.currentTarget)}
              onScroll={e => syncCaret(e.currentTarget)} onInput={e => syncCaret(e.currentTarget)} id="dashboard-topic" ref={input} value={topic} onChange={e => { setTopic(e.target.value); setHighlight(-1); setDismissed(false); setNotice(""); }}
              role={home ? "combobox" : undefined} aria-expanded={home ? expanded : undefined}
              aria-autocomplete={home ? "list" : undefined} aria-controls={expanded ? "dash-options" : undefined}
              aria-activedescendant={expanded && matches[highlight] ? "dash-option-" + highlight : undefined}
              onKeyDown={e => {
                if (!typing || e.nativeEvent.isComposing) return;
                if (e.key === "Escape") { setDismissed(true); setHighlight(-1); }
                if (matches.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
                  e.preventDefault(); setDismissed(false);
                  setHighlight(i => e.key === "ArrowDown" ? (i + 1) % matches.length : (i <= 0 ? matches.length - 1 : i - 1));
                }
                if (expanded && e.key === "Enter" && matches.length) {
                  e.preventDefault(); choose(matches[highlight < 0 ? 0 : highlight]);
                }
              }}
              aria-label={page === "Learn" ? "What do you want to learn?" : "Ask the AI Guide"} autoComplete="off"/>
          </div>
          <button disabled={!topic.trim() || loading || asking} aria-label={page === "Learn" ? "Start learning" : "Send to AI Guide"}>{asking || loading ? <Spinner/> : <ArrowUp size={19}/>}</button>
        </form>
        {page === "Learn" && token && <>
          <div className="project-attach-bar">
            {attachment ? (
              <span className="project-attach-chip">
                {attachment.type === "DOCUMENT" ? <FileText size={13} /> : <FolderGit2 size={13} />}
                <span>
                  {attachment.type === "DOCUMENT" ? attachment.title : attachment.repoUrl}
                </span>
                <button
                  type="button"
                  aria-label="Remove attachment"
                  onClick={() => setAttachment(null)}
                >
                  <X size={13} />
                </button>
              </span>
            ) : (
              <>
                {canUseDocs ? (
                  <label className="project-attach-btn">
                    <FileText size={13} /> Attach Document (.pdf, .md, .txt)
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,.json,.csv,.ts,.tsx,.js,.py"
                      onChange={(e) => void handleFileSelect(e)}
                    />
                  </label>
                ) : (
                  <button type="button" className="project-attach-btn locked" onClick={goPricing}>
                    <Lock size={12} /> Attach Document · Scholar
                  </button>
                )}
                {canUseGithub ? (
                  <button
                    type="button"
                    className="project-attach-btn"
                    onClick={() => setShowGithubInput((v) => !v)}
                  >
                    <FolderGit2 size={13} /> Explain GitHub Repo
                  </button>
                ) : (
                  <button type="button" className="project-attach-btn locked" onClick={goPricing}>
                    <Lock size={12} /> Explain GitHub Repo · Master
                  </button>
                )}
              </>
            )}
          </div>
          {showGithubInput && !attachment && (
            <div className="project-github-inline">
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/owner/repository"
              />
              <button type="button" className="primary" onClick={handleAttachGithub} disabled={!githubUrl.trim()}>
                Attach
              </button>
            </div>
          )}
        </>}
        {home && !typing && <div className="dash-chips" aria-label="Starter prompts">
          {["A game", "A website", "My first loop"].map(label => <button type="button" key={label} onClick={() => {
            setTopic(label);
            setHighlight(-1);
            setDismissed(false);
            setNotice("");
            input.current?.focus();
          }}>{label}</button>)}
        </div>}
        {expanded && <div className="dash-options" id="dash-options" role="listbox" aria-label="Suggestions">
          {matches.map((item, i) => <button type="button" key={item.projectId + item.kind + item.title + i}
            role="option" id={"dash-option-" + i} aria-selected={highlight === i} tabIndex={-1}
            style={{ animationDelay: i * 40 + "ms" }} onPointerDown={e => e.preventDefault()}
            onClick={() => choose(item)}><span>{item.title}</span><small>{item.kind}</small></button>)}
          {!matches.length && <p>No matching suggestions. Press Enter to ask the AI Guide.</p>}
        </div>}
        {page === "AI Guide" && reply && <p className="dash-reply">{reply}</p>}
      </> : <div className="dash-list">
        {projects.length === 0 && <p>No projects yet. <button onClick={() => navigate("Learn")}>Start learning</button></p>}
        {projects.map(project => <div key={project.id}><button onClick={() => openProject ? void openProject(project.id) : setNotice("Sign in to open a learning project.")}>{project.title}</button>
          {page === "Projects" && deleteProject && <button aria-label={`Delete ${project.title}`} onClick={() => {
            if (confirm(`Permanently delete “${project.title}” and its learning history?`)) void deleteProject(project.id);
          }}><Trash2 size={16}/></button>}</div>)}
      </div>}
      {notice && <p className="dash-notice" role="status">{notice} {!token && <a href="/workspace?mode=login">Sign in</a>}</p>}
    </main>
  </div>;
}
