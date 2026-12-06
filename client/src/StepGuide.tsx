import { memo, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { api, type StepGuidance } from "./api";

type Props = {
  projectId: string;
  stepIndex: number;
  token: string;
  openHelp: () => void;
  initialGuide?: StepGuidance;
};
function StepGuide({
  projectId,
  stepIndex,
  token,
  openHelp,
  initialGuide,
}: Props) {
  const [guide, setGuide] = useState<StepGuidance | null>(initialGuide ?? null);
  const [loading, setLoading] = useState(!initialGuide);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (initialGuide) {
      setGuide(initialGuide);
      setLoading(false);
      return;
    }
    let current = true;
    setGuide(null);
    setError("");
    setLoading(true);
    api<StepGuidance | null>(`/projects/${projectId}/ai/guidance`, token, "POST", { stepIndex })
      .then((data) => {
        if (current) setGuide(data);
      })
      .catch(() => {
        if (current)
          setError(
            "We couldn’t prepare the detailed guide just now. You can retry or ask your mentor for help.",
          );
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [projectId, stepIndex, token, retry, initialGuide]);
  if (loading)
    return (
      <div className="guide-loading" role="status">
        <LoaderCircle className="spin" size={17} />
        <div>
          <strong>Preparing your step-by-step guide</strong>
          <p>We’re breaking this task into smaller pieces.</p>
        </div>
      </div>
    );
  if (error)
    return (
      <div className="guide-error" role="alert">
        <p>{error}</p>
        <button onClick={() => setRetry((n) => n + 1)}>Try again</button>{" "}
        <button onClick={openHelp}>Ask your mentor</button>
      </div>
    );
  if (!guide) return <p className="guide-unavailable">No detailed guide was saved for this step. The original instructions are shown above.</p>;
  return (
    <div className="step-guide">
      <section className="guide-intro">
        <div className="guide-label">
          <Sparkles size={15} /> THE BIG PICTURE
        </div>
        <p>{guide.overview}</p>
      </section>
      {guide.article && guide.article.sections?.length > 0 && (
        <article className="guide-article">
          <span className="guide-article-kicker">CONCEPT DEEP DIVE</span>
          <h2>{guide.article.headline}</h2>
          <div className="guide-article-sections">
            {guide.article.sections.map((sec, idx) => (
              <section key={idx} className="guide-article-section">
                <h3>{sec.heading}</h3>
                <p>{sec.body}</p>
              </section>
            ))}
          </div>
        </article>
      )}
      {guide.concepts.length > 0 && (
        <details className="guide-concepts">
          <summary>
            <span>
              <BookOpen size={16} /> Words to know
            </span>
            <ChevronDown size={15} />
          </summary>
          <div>
            {guide.concepts.map((concept, index) => (
              <p key={index}>
                <strong>{concept.term}</strong> {concept.explanation}
              </p>
            ))}
          </div>
        </details>
      )}
      <div className="guide-actions-heading">
        <span>LET’S DO THIS TOGETHER</span>
        <p>Work through these in order, one at a time.</p>
      </div>
      <ol className="guide-actions">
        {guide.actions.map((action, index) => (
          <li key={index}>
            <span className="guide-action-number">{index + 1}</span>
            <div>
              <h3>{action.title}</h3>
              <p>{action.instruction}</p>
              {action.code && (
                <div className="guide-example">
                  <span>EXAMPLE</span>
                  <pre tabIndex={0} aria-label="Code example">
                    <code>{action.code}</code>
                  </pre>
                  {action.codeExplanation && <p>{action.codeExplanation}</p>}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="guide-check">
        <span>
          <CheckCircle2 size={16} /> HOW TO CHECK YOUR WORK
        </span>
        <p>{guide.check}</p>
      </div>
      <button className="guide-help" onClick={openHelp}>
        <Sparkles size={15} /> Still unsure? Ask your mentor
      </button>
    </div>
  );
}

export default memo(StepGuide);
