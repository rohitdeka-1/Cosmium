import type { Dispatch, SetStateAction } from "react";
import { Code2, CreditCard, LogOut, PanelLeftClose, Plus, Sparkles, X } from "lucide-react";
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
  openProject: (id: string) => Promise<void>;
  logout: () => Promise<void>;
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
  openProject,
  logout,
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
      <div className="side-section">
        <div className="side-section-title">
          YOUR PROJECTS{" "}
          <button onClick={() => void goHome()} aria-label="New project">
            <Plus size={16} />
          </button>
        </div>
        <div className="side-projects">
          {projects.slice(0, 8).map((p) => (
            <button
              key={p.id}
              className={`project-link ${view !== "pricing" && project?.id === p.id ? "selected" : ""}`}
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
        <div className="side-note">
          <span className="note-icon">
            <Sparkles size={16} />
          </span>
          <p>
            Every expert was
            <br />
            <strong>once a beginner.</strong>
          </p>
          <span className="note-star">✦</span>
        </div>
        <div className="profile">
          <span className="avatar">{initials(session.user.name)}</span>
          <div>
            <b>{session.user.name}</b>
            <small>Personal workspace</small>
          </div>
          <button
            className="icon-btn"
            onClick={() => void logout()}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
