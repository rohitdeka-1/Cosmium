import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  FileCode2,
  Lightbulb,
} from "lucide-react";
import StepGuide from "../StepGuide";
import type { FileEntry, Project, Step } from "../api";
import { Spinner } from "./Shared";
type Props = {
  project: Project;
  steps: Step[];
  step: Step | undefined;
  files: FileEntry[];
  selectFile: (file: FileEntry) => Promise<void>;
  token: string;
  setHelpOpen: Dispatch<SetStateAction<boolean>>;
  hintOpen: boolean;
  setHintOpen: Dispatch<SetStateAction<boolean>>;
  loading: boolean;
  nextStep: () => Promise<void>;
};
export default function LessonPanel({
  project,
  steps,
  step: currentStep,
  files,
  selectFile,
  token,
  setHelpOpen,
  hintOpen,
  setHintOpen,
  loading,
  nextStep,
}: Props) {
  const openHelp = useCallback(() => setHelpOpen(true), [setHelpOpen]);
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const stepIndex = reviewIndex ?? project.currentStepIndex;
  const reviewing = reviewIndex !== null;
  const step = reviewing ? steps[stepIndex] : currentStep;
  function showStep(index: number | null) {
    setReviewIndex(index);
    setHintOpen(false);
    panelRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }
  return (
    <aside className="lesson-panel" ref={panelRef}>
      <div className="lesson-top">
        <span>YOUR LEARNING PATH</span>
        <BookOpen size={16} />
      </div>
      <div className="progress-line">
        <span>YOUR PROGRESS</span>
        <strong>
          {project.state === "COMPLETED"
            ? steps.length
            : project.currentStepIndex + 1}{" "}
          <small>/ {steps.length}</small>
        </strong>
      </div>
      <div className="progress-track">
        <span
          style={{
            width: `${steps.length ? ((project.state === "COMPLETED" ? steps.length : project.currentStepIndex) / steps.length) * 100 : 0}%`,
          }}
        />
      </div>
      {project.state === "COMPLETED" && !reviewing ? (
        <div className="complete-card">
          <CheckCircle2 size={30} />
          <h2>Look what you built.</h2>
          <p>
            You made it through every step. Take a moment to celebrate how far
            you’ve come.
          </p>
        </div>
      ) : step ? (
        <div className="lesson-content">
          <div className="step-tag">
            <span /> {reviewing ? "REVIEWING STEP" : "CURRENT STEP"}
          </div>
          <div className="step-number">
            STEP {String(stepIndex + 1).padStart(2, "0")}{" "}
            <span> / {String(steps.length).padStart(2, "0")}</span>
          </div>
          <h2>{step.title}</h2>
          <p className="step-instruction">{step.instruction}</p>
          {step.targetFile && (
            <div className="target-file">
              <span>WORKING IN</span>
              <button
                onClick={() => {
                  const f = files.find((file) => file.path === step.targetFile);
                  if (f) void selectFile(f);
                }}
              >
                <FileCode2 size={15} /> {step.targetFile}
              </button>
            </div>
          )}
          <StepGuide
            key={`${project.id}:${stepIndex}`}
            projectId={project.id}
            stepIndex={stepIndex}
            token={token}
            initialGuide={step.guidance}
            openHelp={openHelp}
          />
          <div className="outcome">
            <span>
              <CheckCircle2 size={16} /> THE GOAL
            </span>
            <p>{step.expectedOutcome}</p>
          </div>
          {step.hint && (
            <div className="hint">
              <button onClick={() => setHintOpen(!hintOpen)}>
                <Lightbulb size={16} /> Need a little hint?{" "}
                <ChevronDown size={15} />
              </button>
              {hintOpen && <p>{step.hint}</p>}
            </div>
          )}
          {reviewing ? (
            <button className="review-return" onClick={() => showStep(null)}>
              {project.state === "COMPLETED" ? "Back to overview" : "Back to current step"}
            </button>
          ) : <><button
            className="primary next-button"
            disabled={loading}
            onClick={() => void nextStep()}
          >
            {loading ? (
              <Spinner />
            ) : project.currentStepIndex === steps.length - 1 ? (
              "Finish project"
            ) : (
              "Mark step complete"
            )}{" "}
            <Check size={16} />
          </button>
          <p className="step-footnote">
            Mark complete when you feel ready. Your code is not checked
            automatically.
          </p></> }
        </div>
      ) : (
        <div className="lesson-content">
          <p>Your learning path is not available yet.</p>
        </div>
      )}
      <div className="lesson-list">
        <span>YOUR LEARNING PATH</span>
        {steps.map((s, i) => (
          <button
            type="button"
            className={i === stepIndex && (project.state !== "COMPLETED" || reviewing) ? "current" : ""}
            disabled={i > project.currentStepIndex && project.state !== "COMPLETED"}
            aria-current={i === stepIndex && (project.state !== "COMPLETED" || reviewing) ? "step" : undefined}
            onClick={() => showStep(i === project.currentStepIndex && project.state !== "COMPLETED" ? null : i)}
            key={i}
          >
            <span>
              {i < project.currentStepIndex || project.state === "COMPLETED" ? (
                <Check size={12} />
              ) : (
                i + 1
              )}
            </span>
            <p>{s.title}</p>
          </button>
        ))}
      </div>
    </aside>
  );
}
