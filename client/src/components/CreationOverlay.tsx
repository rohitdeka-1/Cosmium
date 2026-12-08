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
        <div className="creation-art" aria-hidden="true">
          <div className="creation-orbit creation-orbit-outer" />
          <div className="creation-orbit creation-orbit-inner" />
          <div className="creation-core"><Code2 size={30} strokeWidth={1.6} /></div>
          <span className="creation-star creation-star-one"><Sparkles size={16} /></span>
          <span className="creation-star creation-star-two">✦</span>
        </div>
        <div className="creation-kicker"><span /> {building ? "BUILDING YOUR WORKSPACE" : "GETTING TO KNOW YOU"}</div>
        <h2 id="creation-title">{building ? <>Something great is<br /><span>taking shape.</span></> : <>Your learning journey<br /><span>starts here.</span></>}</h2>
        <p id="creation-description">{building ? "We’re putting together your personalized project and learning path. This may take a little while." : "We’re preparing a few questions to make your learning path feel like yours."}</p>
        {topic && <div className="creation-topic"><Sparkles size={14} /> <span>{topic}</span></div>}
        <div className="creation-wait"><span className="creation-dots" aria-hidden="true"><i /><i /><i /></span> {building ? "Creating your workspace" : "Preparing your questions"}</div>
        <p className="creation-hint">Please keep this page open while we work.</p>
      </div>
    </dialog>,
    document.body,
  );
}
