import type { Dispatch, FormEvent, SetStateAction } from "react";
import { Code2, Sparkles } from "lucide-react";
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
          <span>
            YOUR SPACE TO FIGURE IT OUT <span className="tiny-star">✦</span>
          </span>
        </header>
        <div className="auth-content">
          <div className="eyebrow">
            <span className="eyebrow-dot" /> LEARN BY BUILDING
          </div>
          <h1>
            Big ideas start
            <br />
            <span>with small steps.</span>
          </h1>
          <p className="auth-lead">
            Your personal coding workspace, shaped around what you want to
            learn. Get guidance when you need it, and room to figure things out.
          </p>
          <div className="auth-card">
            <div className="auth-card-head">
              <div>
                <h2>
                  {authMode === "register"
                    ? "Start your journey"
                    : "Welcome back"}
                </h2>
                <p>
                  {authMode === "register"
                    ? "Make a little space for your next big idea."
                    : "Pick up right where you left off."}
                </p>
              </div>
              <span className="auth-spark">
                <Sparkles size={20} />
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
                <span>✦</span>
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
          <span>MADE FOR CURIOUS MINDS</span>
          <span>LEARN AT YOUR OWN PACE ✳</span>
        </footer>
      </div>
      <aside className="auth-art">
        <div className="art-top">
          <span>THE COSMIUM APPROACH</span>
          <span>✳</span>
        </div>
        <div className="orbital">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="planet">
            <span>✳</span>
          </div>
          <span className="orbit-star star-one">✦</span>
          <span className="orbit-star star-two">✧</span>
          <span className="orbit-star star-three">✳</span>
          <div className="floating-card float-one">
            <span className="float-icon">
              <Code2 size={17} />
            </span>
            <div>
              <b>Build something real</b>
              <small>Learn by doing, not watching.</small>
            </div>
          </div>
          <div className="floating-card float-two">
            <span className="float-icon peach">
              <Sparkles size={17} />
            </span>
            <div>
              <b>A little help, right on time</b>
              <small>Your mentor is here when you need it.</small>
            </div>
          </div>
        </div>
        <div className="art-bottom">
          <span>01 / A BETTER WAY TO LEARN</span>
          <p>
            Curiosity is
            <br />
            your superpower<span>.</span>
          </p>
          <div>
            ONE STEP AT A TIME <span>✦</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
