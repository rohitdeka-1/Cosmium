import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { ArrowRight, Code2, MessageCircle } from "lucide-react";
import { Logo, Spinner } from "./Shared";
import TypewriterWord from "./TypewriterWord";
type Props = {
  authMode: "login" | "register";
  setAuthMode: Dispatch<SetStateAction<"login" | "register">>;
  setError: Dispatch<SetStateAction<string>>;
  error: string;
  loading: boolean;
  auth: (e: FormEvent<HTMLFormElement>) => void;
  pendingVerificationEmail: string | null;
  cancelVerification: () => void;
  resendVerification: () => Promise<void>;
};

export default function AuthPage({
  authMode,
  setAuthMode,
  setError,
  error,
  loading,
  auth,
  pendingVerificationEmail,
  cancelVerification,
  resendVerification,
}: Props) {
  const [resentNote, setResentNote] = useState("");
  return (
    <div className="auth-shell">
      <div className="auth-main">
        <header className="auth-header">
          <Logo />
          <span>LEARN TO CODE, BY CODING</span>
        </header>
        <div className="auth-content">
          <div className="eyebrow">
            <span className="eyebrow-dot" /> LEARN WITH AI
          </div>
          <h1>
            Learn to <TypewriterWord />.
            <br />
            <span>Practice as you go.</span>
          </h1>
          <p className="auth-lead">
            Explore a topic or project step by step, with hands-on coding and
            an AI learning companion in one place.
          </p>
          <div className="auth-card">
            <div className="auth-card-head">
              <div>
                <h2>
                  {pendingVerificationEmail
                    ? "Check your email"
                    : authMode === "register"
                      ? "Create your account"
                      : "Welcome back"}
                </h2>
                <p>
                  {pendingVerificationEmail
                    ? `We sent a verification link to ${pendingVerificationEmail}.`
                    : authMode === "register"
                      ? "Start your learning journey."
                      : "Sign in to continue learning."}
                </p>
              </div>
              <span className="auth-spark" aria-hidden="true">
                <Code2 size={20} />
              </span>
            </div>
            {pendingVerificationEmail ? (
              <div className="auth-form">
                <p className="settings-hint" style={{ marginTop: 0 }}>
                  Click the verification link in your inbox (valid for 15 minutes) to activate your account and open your workspace.
                </p>
                {resentNote && <p className="settings-feedback" role="status">{resentNote}</p>}
                {error && (
                  <div className="error-box" role="alert">
                    {error}
                  </div>
                )}
                <button
                  type="button"
                  className="primary auth-submit"
                  disabled={loading}
                  onClick={() => {
                    setResentNote("");
                    void resendVerification().then(() => setResentNote("A fresh verification link was sent to your inbox."));
                  }}
                >
                  {loading ? <Spinner /> : "Resend verification link"}{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
                <p className="auth-switch text-center">
                  Wrong email?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setResentNote("");
                      setError("");
                      cancelVerification();
                    }}
                  >
                    Change email
                  </button>
                </p>
              </div>
            ) : (
              <>
                <form onSubmit={auth} className="auth-form">
                  {authMode === "register" && (
                    <label>
                      Name
                      <input
                        required
                        name="name"
                        minLength={2}
                        placeholder="Your name"
                        autoComplete="name"
                      />
                    </label>
                  )}
                  <label>
                    Email address
                    <input
                      required
                      name="email"
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                    />
                  </label>
                  <label>
                    Password
                    <input
                      required
                      name="password"
                      type="password"
                      minLength={authMode === "register" ? 8 : undefined}
                      placeholder="At least 6 characters"
                      autoComplete={
                        authMode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                    />
                  </label>
                  {authMode === "register" && (
                    <label className="auth-terms">
                      <input type="checkbox" name="termsAccepted" required />
                      <span>
                        I accept the{" "}
                        <a href="/terms" target="_blank" rel="noreferrer">
                          Terms &amp; Conditions
                        </a>{" "}
                        and{" "}
                        <a href="/privacy" target="_blank" rel="noreferrer">
                          Privacy Policy
                        </a>
                      </span>
                    </label>
                  )}
                  {error && (
                    <div className="error-box" role="alert">
                      {error}
                    </div>
                  )}
                  <button className="primary auth-submit" disabled={loading}>
                    {loading ? (
                      <Spinner />
                    ) : authMode === "register" ? (
                      "Create your account"
                    ) : (
                      "Sign in"
                    )}{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </form>
                <p className="auth-switch text-center">
                  {authMode === "register"
                    ? "Already have an account?"
                    : "New to Cosmium?"}{" "}
                  <button
                    onClick={() => {
                      setAuthMode(authMode === "register" ? "login" : "register");
                      setError("");
                    }}
                  >
                    {authMode === "register" ? "Sign in" : "Create an account"}
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
        <footer className="auth-footer">
          <span>BUILT FOR LEARNING BY DOING</span>
          <span>YOUR LEARNING, YOUR PACE</span>
        </footer>
      </div>
      <aside className="auth-art">
        <div className="art-top">
          <span>HOW COSMIUM WORKS</span>
        </div>
        <div className="orbital">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="planet">
            <span>✳</span>
          </div>
          <div className="floating-card float-one">
            <span className="float-icon">
              <Code2 size={17} />
            </span>
            <div>
              <b>Practice with code</b>
              <small>Write code as you learn.</small>
            </div>
          </div>
          <div className="floating-card float-two">
            <span className="float-icon peach">
              <MessageCircle size={17} />
            </span>
            <div>
              <b>Learn with an AI companion</b>
              <small>Ask questions as you learn.</small>
            </div>
          </div>
        </div>
        <div className="art-bottom">
          <span>FROM CURIOSITY TO UNDERSTANDING</span>
          <p>
            Make progress
            <br />
            one line at a time<span>.</span>
          </p>
          <div>LEARN / BUILD / REPEAT</div>
        </div>
      </aside>
    </div>
  );
}
