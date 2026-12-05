import type { Dispatch, FormEvent, SetStateAction } from "react";
import { BookOpen, Code2, MoreHorizontal, Plus, Sparkles } from "lucide-react";
import type { Project, User } from "../api";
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
  startProject: (e?: FormEvent) => Promise<void>;
  projects: Project[];
  openProject: (id: string) => Promise<void>;
};

export default function HomePage({
  session,
  topic,
  setTopic,
  loading,
  startProject,
  projects,
  openProject,
}: Props) {
  return (
    <div className="home content-width">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" /> YOUR LEARNING SPACE
          </div>
          <h1>
            Hey {session.user.name.split(" ")[0]}, <span>let’s learn.</span>
          </h1>
          <p>Good to see you. What are you curious about today?</p>
        </div>
        <div className="welcome-flower">✳</div>
      </div>
      <section className="create-panel">
        <div className="panel-orbit panel-orbit-one" />
        <div className="panel-orbit panel-orbit-two" />
        <div className="create-content">
          <div className="panel-label">
            <Sparkles size={15} /> YOUR NEXT IDEA STARTS HERE
          </div>
          <h2>
            What do you want
            <br />
            to learn today<span>?</span>
          </h2>
          <p>
            Pick a topic or a project to practice. We’ll make a learning path just
            for you.
          </p>
          <form className="prompt-box" onSubmit={startProject}>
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
            <span>NEED A LITTLE INSPIRATION?</span>
            {examples.map((example) => (
              <button key={example} onClick={() => setTopic(example)}>
                {example} <Plus size={13} />
              </button>
            ))}
          </div>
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
          <Plus size={16} /> New project
        </button>
      </div>
      {projects.length ? (
        <div className="project-grid grid gap-4">
          {projects.map((p, i) => (
            <button
              className="project-card"
              key={p.id}
              onClick={() => void openProject(p.id)}
            >
              <div className="project-card-top">
                <span className={`project-icon tone-${i % 3}`}>
                  <Code2 size={20} />
                </span>
                <MoreHorizontal size={19} />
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
      <div className="home-footer">
        <span>
          BUILT FOR THE CURIOUS <span>✳</span>
        </span>
        <span>ONE STEP AT A TIME</span>
      </div>
    </div>
  );
}
