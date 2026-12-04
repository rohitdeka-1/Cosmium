import type { Dispatch, SetStateAction } from "react";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import type { Project, Question } from "../api";
import { Spinner } from "./Shared";
type Props = {
  project: Project;
  goHome: () => Promise<void>;
  questions: Question[];
  answers: Record<string, string>;
  setAnswers: Dispatch<SetStateAction<Record<string, string>>>;
  loading: boolean;
  setup: () => Promise<void>;
};

export default function ClarifyPage({
  project,
  goHome,
  questions,
  answers,
  setAnswers,
  loading,
  setup,
}: Props) {
  return (
    <div className="clarify-page content-width">
      <button className="back-link" onClick={() => void goHome()}>
        <ArrowLeft size={16} /> Back to overview
      </button>
      <div className="clarify-heading">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> LET’S MAKE IT YOURS
        </div>
        <h1>
          A little more <span>about you.</span>
        </h1>
        <p>
          A few quick questions help us shape a workspace that fits how you
          learn.
        </p>
      </div>
      <div className="clarify-layout">
        <div className="questions">
          {questions.map((q, i) => (
            <section className="question-card" key={q.id}>
              <div className="question-number">
                QUESTION {String(i + 1).padStart(2, "0")}{" "}
                <span> / {String(questions.length).padStart(2, "0")}</span>
              </div>
              <h2>{q.question}</h2>
              <div className="option-list">
                {q.options?.map((option) => (
                  <button
                    key={option}
                    className={`option ${answers[q.id] === option ? "chosen" : ""}`}
                    onClick={() => setAnswers({ ...answers, [q.id]: option })}
                  >
                    <span className="radio">
                      {answers[q.id] === option && <span />}
                    </span>
                    {option}
                    {answers[q.id] === option && <Check size={16} />}
                  </button>
                ))}
              </div>
              <label className="custom-answer">
                Or tell us in your own words
                <input
                  value={
                    answers[q.id] && !q.options?.includes(answers[q.id])
                      ? answers[q.id]
                      : ""
                  }
                  onChange={(e) =>
                    setAnswers({ ...answers, [q.id]: e.target.value })
                  }
                  placeholder="Type your answer..."
                />
              </label>
            </section>
          ))}
          <button
            className="primary setup-button"
            disabled={loading || questions.some((q) => !answers[q.id]?.trim())}
            onClick={() => void setup()}
          >
            {loading ? (
              <>
                <Spinner /> Creating your workspace...
              </>
            ) : (
              <>
                Create my workspace <Sparkles size={17} />
              </>
            )}
          </button>
          <p className="setup-note text-center">
            This can take a little moment. Good things take a little time.
          </p>
        </div>
        <aside className="journey-card">
          <div className="journey-icon">
            <Sparkles size={20} />
          </div>
          <div className="section-kicker">YOUR STARTING POINT</div>
          <h3>{project.topic}</h3>
          <div className="journey-divider" />
          <p>
            We’ll turn your idea into a hands-on project with a clear path
            forward.
          </p>
          <div className="journey-step">
            <span>1</span> Tell us what you want to learn <Check size={15} />
          </div>
          <div className="journey-step current">
            <span>2</span> Make it your own
          </div>
          <div className="journey-step">
            <span>3</span> Start building
          </div>
        </aside>
      </div>
    </div>
  );
}
