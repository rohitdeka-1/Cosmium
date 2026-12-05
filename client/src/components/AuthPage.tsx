import type { Dispatch, FormEvent, SetStateAction } from "react";
import { ArrowRight, Code2, MessageCircle } from "lucide-react";
import { Logo, Spinner } from "./Shared";
type Props = {
  authMode: "login" | "register";
  setAuthMode: Dispatch<SetStateAction<"login" | "register">>;
  setError: Dispatch<SetStateAction<string>>;
  error: string;
  loading: boolean;
  auth: (e: FormEvent<HTMLFormElement>) => void;
};

export default function AuthPage({
  authMode,
  setAuthMode,
  setError,
  error,
  loading,
  auth,
}: Props) {
  return (
    <div className="auth-shell">
      <div className="auth-main">
        <header className="auth-header">
          <Logo />
          <span>LEARN TO CODE, BY CODING</span>
        </header>
        <div className="auth-content">
          <div className="eyebrow">
            <span className="eyebrow-dot" /> LEARN BY BUILDING
          </div>
          <h1>
            Learn to <span className="auth-rotating-word" aria-label="code, think, rethink, and create"><span aria-hidden="true"><span>code.</span><span>think.</span><span>rethink.</span><span>create.</span></span></span>
            <br />
            <span>Build as you go.</span>
          </h1>
          <p className="auth-lead">
            Pick a project and work through it step by step, with a code editor
            and guidance in one place.
          </p>
          <div className="auth-card">
            <div className="auth-card-head">
              <div>
                <h2>
                  {authMode === "register"
                    ? "Create your account"
                    : "Welcome back"}
                </h2>
                <p>
                  {authMode === "register"
                    ? "Start building your first project."
                    : "Sign in to continue your projects."}
                </p>
              </div>
              <span className="auth-spark" aria-hidden="true">
                <Code2 size={20} />
              </span>
            </div>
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
                  minLength={6}
                  placeholder="At least 6 characters"
                  autoComplete={
                    authMode === "register"
                      ? "new-password"
                      : "current-password"
                  }
                />
              </label>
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
          </div>
        </div>
        <footer className="auth-footer">
          <span>BUILT FOR LEARNING BY DOING</span>
          <span>YOUR PROJECTS, YOUR PACE</span>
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
              <b>Work on a project</b>
              <small>Write code as you learn.</small>
            </div>
          </div>
          <div className="floating-card float-two">
            <span className="float-icon peach">
              <MessageCircle size={17} />
            </span>
            <div>
              <b>Get help when you need it</b>
              <small>Ask questions as you build.</small>
            </div>
          </div>
        </div>
        <div className="art-bottom">
          <span>FROM IDEA TO WORKING CODE</span>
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
