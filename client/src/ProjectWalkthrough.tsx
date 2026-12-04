import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileCode2,
  Folder,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { api, type Project } from "./api";

type Walkthrough = {
  overview: string;
  starter: string;
  files: { path: string; explanation: string }[];
  yourWork: { feature: string; path?: string | null; description: string }[];
};
type Props = {
  project: Project;
  token: string;
  onStart: () => void;
  onBack: () => void;
};
export default function ProjectWalkthrough({
  project,
  token,
  onStart,
  onBack,
}: Props) {
  const [walkthrough, setWalkthrough] = useState<Walkthrough | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setWalkthrough(null);
    api<Walkthrough>(
      `/projects/${project.id}/ai/walkthrough`,
      token,
      "POST",
      {},
    )
      .then((result) => {
        if (active) setWalkthrough(result);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [project.id, token, attempt]);
  const steps = project.curriculumPlan?.steps || [];
  return (
    <div className="walkthrough-page content-width">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={16} /> All projects
      </button>
      <div className="walkthrough-heading">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> GET TO KNOW YOUR PROJECT
        </div>
        <h1 tabIndex={-1} ref={heading}>
          Let’s look at what <span>we’re building.</span>
        </h1>
        <p>
          Before you start coding, take a moment to explore your workspace and
          what you’ll be working on.
        </p>
      </div>
      <div className="walkthrough-layout">
        <div className="walkthrough-main">
          {loading ? (
            <div className="walkthrough-loading" role="status">
              <LoaderCircle className="spin" size={21} />
              <div>
                <strong>Getting your project tour ready</strong>
                <p>We’re looking through your files and learning plan.</p>
              </div>
            </div>
          ) : error ? (
            <div className="walkthrough-error" role="alert">
              <strong>We couldn’t prepare the detailed tour.</strong>
              <p>
                You can try again or use the file list and learning plan below
                to get started.
              </p>
              <button onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            </div>
          ) : (
            walkthrough && (
              <>
                <section className="tour-card tour-overview">
                  <div className="tour-label">
                    <Sparkles size={16} /> THE BIG PICTURE
                  </div>
                  <h2>Your project, in plain words.</h2>
                  <p>{walkthrough.overview}</p>
                </section>
                <section className="tour-card">
                  <div className="tour-label">
                    <CheckCircle2 size={16} /> WHAT’S ALREADY HERE
                  </div>
                  <h2>A head start, made for you.</h2>
                  <p>{walkthrough.starter}</p>
                </section>
              </>
            )
          )}
          <section className="tour-card">
            <div className="tour-label">
              <Folder size={16} /> YOUR WORKSPACE
            </div>
            <h2>What each file is for.</h2>
            <p className="tour-muted">
              These are the files currently in your workspace. You’ll find them
              in the explorer.
            </p>
            <div className="tour-files">
              {(project.files || [])
                .filter((f) => !f.isDirectory)
                .map((file) => (
                  <div className="tour-file" key={file.id}>
                    <span className="tour-file-icon">
                      <FileCode2 size={17} />
                    </span>
                    <div>
                      <strong>{file.path}</strong>
                      <p>
                        {walkthrough?.files.find(
                          (item) => item.path === file.path,
                        )?.explanation || "Available in your workspace."}
                      </p>
                    </div>
                  </div>
                ))}
              {!project.files?.some((f) => !f.isDirectory) && (
                <p className="tour-muted">
                  There are no files in this workspace yet.
                </p>
              )}
            </div>
          </section>
          <section className="tour-card">
            <div className="tour-label">
              <BookOpen size={16} /> YOUR PART
            </div>
            <h2>Here’s what you’ll build.</h2>
            <p className="tour-muted">
              We’ll guide you through each part one step at a time.
            </p>
            <div className="tour-work">
              {walkthrough?.yourWork.length
                ? walkthrough.yourWork.map((work, i) => (
                    <div className="tour-work-item" key={i}>
                      <span>{i + 1}</span>
                      <div>
                        <h3>{work.feature}</h3>
                        {work.path && <code>{work.path}</code>}
                        <p>{work.description}</p>
                      </div>
                    </div>
                  ))
                : steps.map((step, i) => (
                    <div className="tour-work-item" key={i}>
                      <span>{i + 1}</span>
                      <div>
                        <h3>{step.title}</h3>
                        {step.targetFile && <code>{step.targetFile}</code>}
                        <p>{step.instruction}</p>
                      </div>
                    </div>
                  ))}
            </div>
          </section>
          <div className="tour-bottom">
            <button
              className="primary tour-start"
              onClick={onStart}
              disabled={loading}
            >
              {project.currentStepIndex > 0 || project.state === "COMPLETED"
                ? "Return to my workspace"
                : "Start learning"}{" "}
              <Sparkles size={16} />
            </button>
            <p>You can come back to this project tour whenever you like.</p>
          </div>
        </div>
        <aside className="tour-side">
          <div className="tour-side-icon">
            <Sparkles size={20} />
          </div>
          <div className="section-kicker">YOUR LEARNING PROJECT</div>
          <h3>{project.title}</h3>
          <p>{project.topic}</p>
          <div className="tour-side-divider" />
          <div className="tour-side-item">
            <CheckCircle2 size={17} />
            <span>Explore your workspace</span>
          </div>
          <div className="tour-side-item">
            <BookOpen size={17} />
            <span>
              {steps.length} guided {steps.length === 1 ? "step" : "steps"}
            </span>
          </div>
          <div className="tour-side-note">
            No need to know everything now. We’ll take it one step at a time.
          </div>
        </aside>
      </div>
    </div>
  );
}
