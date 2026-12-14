import type { Dispatch, SetStateAction } from "react";
import { BookOpen, Code2, CreditCard, ChevronRight, PanelLeftClose, Plus, ShieldCheck, X } from "lucide-react";
import type { Project, User } from "../api";
import { Logo, initials } from "./Shared";
type Props = {
  sidebarOpen: boolean;
  setSidebarOpen: Dispatch<SetStateAction<boolean>>;
  onCollapse: () => void;
  view: string;
  projects: Project[];
  project: Project | null;
  session: { user: User };
  goHome: () => Promise<void>;
  goPricing: () => Promise<void>;
  goKnowledge: () => Promise<void>;
  goAdmin: () => Promise<void>;
  goProfile: (section?: "account" | "subscription") => Promise<void>;
  openProject: (id: string) => Promise<void>;
};

export default function Sidebar({
  sidebarOpen,
  setSidebarOpen,
  onCollapse,
  view,
  projects,
  project,
  session,
  goHome,
  goPricing,
  goKnowledge,
  goAdmin,
  goProfile,
  openProject,
}: Props) {
  return (
    <aside id="app-sidebar" className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-top">
        <Logo />
        <button className="icon-btn sidebar-collapse" onClick={onCollapse} aria-label="Hide sidebar" aria-controls="app-sidebar" aria-expanded={true} title="Hide sidebar">
          <PanelLeftClose size={19} />
        </button>
        <button
          className="icon-btn mobile-close"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>
      <div className="side-label">YOUR SPACE</div>
      <button
        className={`side-link ${view === "home" ? "active" : ""}`}
        onClick={() => void goHome()}
      >
        <span className="side-icon">⌘</span> Overview{" "}
        <span className="side-shortcut">⌘ 1</span>
      </button>
      <button className={`side-link ${view === "pricing" ? "active" : ""}`} onClick={() => void goPricing()}>
        <CreditCard className="side-pricing-icon" size={18} /> Pricing
      </button>
      {(session.user.role === "ADMIN" || session.user.plan === "SCHOLAR" || session.user.plan === "MASTER") && (
        <button className={`side-link ${view === "knowledge" ? "active" : ""}`} onClick={() => void goKnowledge()}>
          <BookOpen size={18} /> Knowledge base
        </button>
      )}
      {session.user.role === "ADMIN" && <button className={`side-link ${view === "admin" ? "active" : ""}`} onClick={() => void goAdmin()}><ShieldCheck size={18} /> Admin panel</button>}
      <div className="side-section">
        <div className="side-section-title">
          <span>Your projects</span>
          <button onClick={async () => { await goHome(); requestAnimationFrame(() => document.getElementById("dashboard-topic")?.focus()); }} aria-label="New project">
            <Plus size={16} />
          </button>
        </div>
        <div className="side-projects">
          {projects.slice(0, 8).map((p) => (
            <button
              key={p.id}
              className={`project-link ${view !== "pricing" && view !== "admin" && view !== "knowledge" && project?.id === p.id ? "selected" : ""}`}
              onClick={() => void openProject(p.id)}
            >
              <span className="project-mini">
                <Code2 size={14} />
              </span>
              <span>{p.title}</span>
            </button>
          ))}
          {projects.length === 0 && (
            <p className="side-empty">Your projects will live here.</p>
          )}
        </div>
      </div>
      <div className="side-bottom">
        <button className="side-credits-card" onClick={() => void goProfile("subscription")} aria-label="View credit usage and plan">
          <div className="side-credits-top">
            <span>{(session.user.plan ?? "FREE").toLowerCase()} plan</span>
            <strong>{(session.user.creditsBalance ?? 200).toLocaleString()} credits</strong>
          </div>
          <div className="side-credits-track">
            <div
              className="side-credits-fill"
              style={{
                width: `${Math.min(100, Math.round(((session.user.creditsBalance ?? 200) / (session.user.plan === "MASTER" ? 2600 : session.user.plan === "SCHOLAR" ? 1200 : session.user.plan === "LEARNER" ? 500 : 200)) * 100))}%`,
              }}
            />
          </div>
        </button>
        <button className="profile profile-link" onClick={() => void goProfile()} aria-label="Open profile">
          <span className="avatar">{initials(session.user.name)}</span>
          <span className="profile-info">
            <b>{session.user.name}</b>
            <small>Account settings</small>
          </span>
          <ChevronRight size={17} />
        </button>
      </div>
    </aside>
  );
}
