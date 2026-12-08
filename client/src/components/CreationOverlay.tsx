import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Code2, Sparkles } from "lucide-react";

type Props = { stage: "questions" | "workspace"; topic: string };

export default function CreationOverlay({ stage, topic }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.focus();
    return () => dialog.close();
  }, []);

  const building = stage === "workspace";
  return createPortal(
    <dialog
      ref={dialogRef}
      className="creation-dialog"
      aria-labelledby="creation-title"
      aria-describedby="creation-description"
      onCancel={(event) => event.preventDefault()}
      tabIndex={-1}
    >
      <div className="creation-card" role="status" aria-live="polite">
        <div className="creation-header">
          <div className="creation-brand"><span className="creation-brand-mark">✳</span> COSMIUM <span className="creation-header-divider" /> YOUR LEARNING SPACE</div>
          <span className="creation-live"><span /> IN PROGRESS</span>
        </div>
        <div className="creation-content">
          <div className="creation-icon" aria-hidden="true"><Sparkles size={20} strokeWidth={1.7} /></div>
          <h2 id="creation-title">{building ? "Creating your workspace" : "Getting things ready"}</h2>
          <p id="creation-description">{building ? "We’re building your project and shaping a learning path around your answers." : "We’re preparing a few questions to personalize your learning experience."}</p>
          {topic && (
            <div className="creation-topic">
              <span className="creation-topic-label">YOUR TOPIC</span>
              <span className="creation-topic-name">{topic}</span>
              <Code2 size={15} aria-hidden="true" />
            </div>
          )}
          <div className="creation-progress" aria-hidden="true"><span /></div>
          <div className="creation-footer"><span className="creation-current"><span className="creation-spinner" aria-hidden="true" /> {building ? "Building your project" : "Preparing your questions"}</span><span>Keep this page open</span></div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
