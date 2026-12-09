import { useState } from "react";
import type {
  CSSProperties,
  Dispatch,
  FormEvent,
  PointerEvent,
  RefObject,
  SetStateAction,
} from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Code2,
  Maximize2,
  Minimize2,
  Sparkles,
} from "lucide-react";
import CodeEditor from "../CodeEditor";
import FileExplorer from "./FileExplorer";
import LessonPanel from "./LessonPanel";
import EditorTabs from "./EditorTabs";
import HelpDrawer from "./HelpDrawer";
import ExecutionPanel from "./ExecutionPanel";
import type { FileEntry, Message, Project, SelectedCode, Step } from "../api";
type Props = {
  project: Project;
  goHome: () => Promise<void>;
  saveState: "saved" | "saving" | "unsaved";
  flush: () => Promise<void>;
  files: FileEntry[];
  setProject: Dispatch<SetStateAction<Project | null>>;
  setView: Dispatch<SetStateAction<"home" | "clarify" | "intro" | "workspace" | "pricing" | "admin" | "knowledge">>;
  isFullscreen: boolean;
  toggleFullscreen: () => Promise<void>;
  setHelpOpen: Dispatch<SetStateAction<boolean>>;
  helpOpen: boolean;
  messages: Message[];
  asking: boolean;
  ask: (event: FormEvent) => Promise<void>;
  helpText: string;
  setHelpText: Dispatch<SetStateAction<string>>;
  selectedCode: SelectedCode | null;
  setSelectedCode: Dispatch<SetStateAction<SelectedCode | null>>;
  askAboutSelection: (path: string, code: string) => void;
  workspaceGridRef: RefObject<HTMLDivElement | null>;
  lessonWidth: number;
  setFiles: Dispatch<SetStateAction<FileEntry[]>>;
  token: string;
  setError: Dispatch<SetStateAction<string>>;
  activePath: string;
  openPaths: string[];
  closeFile: (path: string) => Promise<void>;
  selectFile: (file: FileEntry) => Promise<void>;
  draft: string;
  edit: (value: string) => void;
  dragLesson: (event: PointerEvent<HTMLDivElement>) => void;
  resizeLesson: (width: number) => void;
  steps: Step[];
  step: Step | undefined;
  hintOpen: boolean;
  setHintOpen: Dispatch<SetStateAction<boolean>>;
  loading: boolean;
  nextStep: () => Promise<void>;
};

export default function WorkspacePage({
  project,
  goHome,
  saveState,
  flush,
  files,
  setProject,
  setView,
  isFullscreen,
  toggleFullscreen,
  setHelpOpen,
  helpOpen,
  messages,
  asking,
  ask,
  helpText,
  setHelpText,
  selectedCode,
  setSelectedCode,
  askAboutSelection,
  workspaceGridRef,
  lessonWidth,
  setFiles,
  token,
  setError,
  activePath,
  openPaths,
  closeFile,
  selectFile,
  draft,
  edit,
  dragLesson,
  resizeLesson,
  steps,
  step,
  hintOpen,
  setHintOpen,
  loading,
  nextStep,
}: Props) {
  const [wordWrap, setWordWrap] = useState(false);
  return (
    <div className="workspace">
      <div className="workspace-header">
        <div>
          <button className="back-link" onClick={() => void goHome()}>
            <ArrowLeft size={15} /> All projects
          </button>
          <div className="workspace-title">
            <span className="project-icon tone-0">
              <Code2 size={19} />
            </span>
            <div>
              <h1>{project.title}</h1>
              <p>
                {project.language} <span>·</span>{" "}
                {project.state === "COMPLETED"
                  ? "Completed"
                  : "Learning in progress"}
              </p>
            </div>
          </div>
        </div>
        <div className="workspace-header-actions">
          <span className="save-indicator">
            <span
              className={saveState === "saved" ? "saved-dot" : "pending-dot"}
            />
            {saveState === "saved"
              ? "All changes saved"
              : saveState === "saving"
                ? "Saving..."
                : "Unsaved changes"}
          </span>
          <button
            className="tour-reopen"
            onClick={async () => {
              try {
                await flush();
                setProject({ ...project, files });
                setView("intro");
              } catch {
                /* Keep unsaved work visible. */
              }
            }}
          >
            <BookOpen size={16} /> Project tour
          </button>
          <button
            className="fullscreen-button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
            title={isFullscreen ? "Exit full screen" : "Enter full screen"}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{isFullscreen ? "Exit full screen" : "Full screen"}</span>
          </button>
          <button
            className="help-button"
            onClick={() => setHelpOpen(true)}
            onMouseEnter={(event) => {
              for (const animation of event.currentTarget.getAnimations({ subtree: true })) {
                if (animation instanceof CSSAnimation && animation.animationName === "help-rings-arrive") {
                  animation.currentTime = 0;
                  animation.play();
                }
              }
            }}
          >
            <span className="help-rings" aria-hidden="true" />
            <Sparkles size={16} /> I’m stuck
          </button>
        </div>
      </div>
      <div
        className="workspace-grid"
        ref={workspaceGridRef}
        style={{ "--lesson-width": `${lessonWidth}px` } as CSSProperties}
      >
        <FileExplorer
          project={project}
          token={token}
          files={files}
          setFiles={setFiles}
          setError={setError}
          activePath={activePath}
          selectFile={selectFile}
        />
        <section className="editor">
          <EditorTabs paths={openPaths} activePath={activePath} files={files} selectFile={selectFile} closeFile={closeFile} />
          {activePath ? (
            <>
              <div className="editor-breadcrumb">
                {activePath.split("/").map((part, i) => (
                  <span key={i}>
                    {i > 0 && <ChevronRight size={12} />} {part}
                  </span>
                ))}
              </div>
              {openPaths.map((path) => {
                const file = files.find((entry) => entry.path === path);
                if (!file) return null;
                return (
                  <div className="editor-code-pane" key={path} hidden={path !== activePath}>
                    <CodeEditor path={path} value={path === activePath ? draft : file.content} onChange={edit} onAskSelection={askAboutSelection} wordWrap={wordWrap} onToggleWordWrap={() => setWordWrap((current) => !current)} />
                  </div>
                );
              })}
            </>
          ) : (
            <div className="editor-empty">
              <Code2 size={32} />
              <h3>Your canvas awaits.</h3>
              <p>Select a file from the explorer to start building.</p>
            </div>
          )}
          <ExecutionPanel key={project.id} projectId={project.id} token={token} files={files} activePath={activePath} flush={flush} />
        </section>
        <div
          className="lesson-resize"
          role="separator"
          aria-label="Resize learning path"
          aria-orientation="vertical"
          aria-valuemin={260}
          aria-valuemax={650}
          aria-valuenow={lessonWidth}
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragLesson(e);
          }}
          onPointerMove={dragLesson}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              resizeLesson(lessonWidth + (e.key === "ArrowLeft" ? 20 : -20));
            }
          }}
        >
          <span />
        </div>
        {helpOpen ? (
          <HelpDrawer setHelpOpen={setHelpOpen} messages={messages} asking={asking} ask={ask} helpText={helpText} setHelpText={setHelpText} selectedCode={selectedCode} setSelectedCode={setSelectedCode} />
        ) : <LessonPanel
          key={project.id}
          project={project}
          steps={steps}
          step={step}
          files={files}
          selectFile={selectFile}
          token={token}
          setHelpOpen={setHelpOpen}
          hintOpen={hintOpen}
          setHintOpen={setHintOpen}
          loading={loading}
          nextStep={nextStep}
        />}
      </div>
    </div>
  );
}
