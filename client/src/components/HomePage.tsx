import { useState, type ChangeEvent, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { BookOpen, Code2, FileText, FolderGit2, Lock, Plus, Sparkles, Trash2, X } from "lucide-react";
import type { Project, User } from "../api";
import type { ProjectAttachment } from "../hooks/useAppController";
import { Spinner } from "./Shared";
const examples = [
  "Build a REST API",
  "Understand React hooks",
  "Learn data structures",
];
type Props = {
  session: { user: User };
  topic: string;
  setTopic: Dispatch<SetStateAction<string>>;
  loading: boolean;
  startProject: (e?: FormEvent, attachment?: ProjectAttachment | null) => Promise<void>;
  projects: Project[];
  openProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<boolean>;
  goPricing: () => void;
};

const readFileAsBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

export default function HomePage({
  session,
  topic,
  setTopic,
  loading,
  startProject,
  projects,
  openProject,
  deleteProject,
  goPricing,
}: Props) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<ProjectAttachment | null>(null);
  const [showGithubInput, setShowGithubInput] = useState(false);
  const [githubUrl, setGithubUrl] = useState("");

  const isAdmin = session.user.role === "ADMIN";
  const canUseDocs =
    isAdmin || session.user.plan === "SCHOLAR" || session.user.plan === "MASTER";
  const canUseGithub = isAdmin || session.user.plan === "MASTER";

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

  async function handleSubmit(e: FormEvent) {
    await startProject(e, attachment);
    setAttachment(null);
    setGithubUrl("");
    setShowGithubInput(false);
  }

  async function confirmDelete(project: Project) {
    if (!window.confirm(`Delete “${project.title}”? This permanently deletes the project, its files, and its learning history.`)) return;
    setDeletingId(project.id);
    try {
      await deleteProject(project.id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="home content-width">
      <div className="welcome-row">
        <div>
          <h1>
            Hey {session.user.name.split(" ")[0]}, <span>let’s learn.</span>
          </h1>
        </div>
        <div className="welcome-flower">✳</div>
      </div>
      <div className="home-grid">
      <section className="create-panel">
        <div className="panel-orbit panel-orbit-one" />
        <div className="panel-orbit panel-orbit-two" />
        <div className="create-content">
          <h2>
            What do you want
            <br />
            to learn today<span>?</span>
          </h2>
          <p>
            Choose a topic and we’ll create your learning path.
          </p>
          <form className="prompt-box" onSubmit={(e) => void handleSubmit(e)}>
            <span className="prompt-spark">✳</span>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="I want to learn how to..."
              aria-label="What do you want to learn?"
              required
            />
            <button className="primary" disabled={loading || !topic.trim()}>
              {loading ? (
                <Spinner />
              ) : (
                <>
                  Start learning <Sparkles size={15} />
                </>
              )}
            </button>
          </form>
          <div className="suggestions">
            {examples.map((example) => (
              <button key={example} type="button" onClick={() => setTopic(example)}>
                {example} <Plus size={13} />
              </button>
            ))}
          </div>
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
        </div>
        <div className="planet-illustration">
          <div className="planet-ring ring-a" />
          <div className="planet-ring ring-b" />
          <div className="planet-core">✳</div>
          <span className="planet-star ps-one">✦</span>
          <span className="planet-star ps-two">✧</span>
          <span className="planet-star ps-three">✦</span>
        </div>
      </section>
      <aside className="home-projects-rail">
      <div className="section-heading">
        <div>
          <span className="section-kicker">PICK UP WHERE YOU LEFT OFF</span>
          <h2>
            Your projects{" "}
            <span>{String(projects.length).padStart(2, "0")}</span>
          </h2>
        </div>
        <button
          className="text-action"
          onClick={() =>
            document
              .querySelector<HTMLInputElement>(".prompt-box input")
              ?.focus()
          }
        >
          <Plus size={16} /> New
        </button>
      </div>
      {projects.length ? (
        <div className="home-projects-list">
          {projects.map((p, i) => (
            <div className="project-card-wrapper" key={p.id}>
            <button
              className="project-card"
              onClick={() => void openProject(p.id)}
              disabled={deletingId === p.id}
            >
              <div className="project-card-top">
                <span className={`project-icon tone-${i % 3}`}>
                  <Code2 size={20} />
                </span>
              </div>
              <div className="project-body">
                <div className="project-meta">
                  {p.language.toUpperCase()} <span>·</span>{" "}
                  {p.state === "COMPLETED"
                    ? "COMPLETED"
                    : p.state === "CLARIFYING"
                      ? "SETTING UP"
                      : "IN PROGRESS"}
                </div>
                <h3>{p.title}</h3>
                <p>{p.topic}</p>
              </div>
              <div className="project-card-bottom">
                <span>
                  {p.state === "COMPLETED"
                    ? "Completed"
                    : p.state === "CLARIFYING"
                      ? "Continue setup"
                      : "Continue learning"}
                </span>
                <span>↗</span>
              </div>
            </button>
            <button
              className="project-delete"
              type="button"
              aria-label={`Delete ${p.title}`}
              title="Delete project"
              disabled={deletingId !== null}
              onClick={() => void confirmDelete(p)}
            >
              {deletingId === p.id ? <Spinner /> : <Trash2 size={16} />}
            </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-projects">
          <span className="empty-icon">
            <BookOpen size={21} />
          </span>
          <div>
            <strong>A fresh start looks good on you.</strong>
            <p>
              Your learning projects will show up here. Start with an idea
              above.
            </p>
          </div>
          <span className="empty-star">✧</span>
        </div>
      )}
      </aside>
      </div>
      <div className="home-footer">
        <span>
          BUILT FOR THE CURIOUS <span>✳</span>
        </span>
        <span>ONE STEP AT A TIME</span>
      </div>
    </div>
  );
}
