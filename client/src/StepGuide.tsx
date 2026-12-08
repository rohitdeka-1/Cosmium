import { memo, useEffect, useRef, useState } from "react";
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
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const requestVersion = useRef(0);
  useEffect(() => {
    let current = true;
    const version = ++requestVersion.current;
    setGuide(initialGuide ?? null);
    setError("");
    setLoading(!initialGuide);
    api<StepGuidance | null>(`/projects/${projectId}/ai/guidance`, token, "POST", { stepIndex })
      .then((data) => {
        if (current && requestVersion.current === version) setGuide(data);
      })
      .catch(() => {
        if (current && requestVersion.current === version && !initialGuide)
          setError(
            "We couldn’t prepare the detailed guide just now. You can retry or ask your mentor for help.",
          );
      })
      .finally(() => {
        if (current && requestVersion.current === version) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [projectId, stepIndex, token, retry, initialGuide]);
  async function refreshGuide() {
    ++requestVersion.current;
    setRefreshing(true);
    setRefreshError("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 75_000);
    try {
      const improved = await api<StepGuidance | null>(`/projects/${projectId}/ai/guidance`, token, "POST", { stepIndex, refresh: true }, controller.signal);
      if (!improved) throw new Error("Guide unavailable");
      if ((guide?.actions.some((action) => action.code?.trim()) && !improved.actions.some((action) => action.code?.trim())) || improved.actions.some((action) => action.code?.trim() && (action.codeBreakdown?.length ?? 0) < 2)) {
        throw new Error("The server returned a guide without the detailed code breakdown. Please make sure the latest backend is deployed, then try again.");
      }
      setGuide(improved);
    } catch (err) {
      setRefreshError(controller.signal.aborted
        ? "Updating took too long. Please try again; the previous guide is still available."
        : err instanceof Error && err.message.startsWith("The server returned")
          ? err.message
          : "Couldn’t update the guide. Please try again; the previous guide is still available.");
    } finally {
      window.clearTimeout(timer);
      setRefreshing(false);
    }
  }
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
  if (refreshing)
    return (
      <div className="guide-loading" role="status" aria-live="polite">
        <LoaderCircle className="spin" size={17} />
        <div><strong>Adding detailed explanations</strong><p>We’re breaking down the code and its arguments. This can take a little while.</p></div>
      </div>
    );
  if (!guide) return <div className="guide-unavailable"><p>No detailed guide was saved for this step.</p><button className="guide-refresh" disabled={refreshing} onClick={() => void refreshGuide()}>{refreshing ? "Preparing guide…" : "Create detailed guide"}</button>{refreshError && <p role="alert">{refreshError}</p>}</div>;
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
                  {!!action.codeBreakdown?.length && (
                    <div className="guide-code-breakdown">
                      <h4>Understanding the code</h4>
                      <dl>
                        {action.codeBreakdown.map((part, partIndex) => (
                          <div key={partIndex}><dt><code>{part.fragment}</code></dt><dd>{part.explanation}</dd></div>
                        ))}
                      </dl>
                    </div>
                  )}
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
      <button className="guide-refresh" disabled={refreshing} onClick={() => void refreshGuide()}>{refreshing ? "Updating explanations…" : "Explain this step in more detail"}</button>
      {refreshError && <p className="guide-refresh-error" role="alert">{refreshError}</p>}
    </div>
  );
}

export default memo(StepGuide);
