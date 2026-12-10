import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { ArrowRight } from "lucide-react";
import { Spinner } from "./Shared";
import AuthLayout from "./AuthLayout";
import { api } from "../api";
import { getError } from "./Shared";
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
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");

  async function requestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResetError("");
    setResetLoading(true);
    try {
      await api("/auth/forgot-password", undefined, "POST", { email: resetEmail });
      setResetSent(true);
    } catch (err) {
      setResetError(getError(err));
    } finally {
      setResetLoading(false);
    }
  }
  return (
    <AuthLayout>
      <div className="auth-card">
        <div className="auth-card-head">
          <div>
            <h1>
              {pendingVerificationEmail
                ? "Check your email"
                : forgotOpen
                  ? "Reset your password"
                : authMode === "register"
                  ? "Create your account"
                  : <>Welcome <em>back.</em></>}
            </h1>
            <p>
              {pendingVerificationEmail
                ? `We sent a verification link to ${pendingVerificationEmail}.`
                : forgotOpen
                  ? "We’ll email you a link to choose a new password."
                : authMode === "register"
                  ? "Start your learning journey."
                  : "Sign in to continue learning."}
            </p>
          </div>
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
        ) : forgotOpen ? (
          <div className="auth-form">
            {resetSent ? (
              <p role="status">If an account exists for this email, a reset link will be sent. Please check your inbox.</p>
            ) : (
              <form className="auth-form reset-request-form" onSubmit={(event) => void requestReset(event)}>
                <label>Email address<input type="email" autoComplete="email" required value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} placeholder="you@example.com" /></label>
                {resetError && <div className="error-box" role="alert">{resetError}</div>}
                <button className="primary auth-submit" disabled={resetLoading}>{resetLoading ? <Spinner /> : "Send reset link"}</button>
              </form>
            )}
            <p className="auth-switch text-center"><button type="button" onClick={() => { setForgotOpen(false); setResetSent(false); setResetError(""); }}>Back to sign in</button></p>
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
                  placeholder={authMode === "register" ? "At least 8 characters" : "Your password"}
                  autoComplete={
                    authMode === "register"
                      ? "new-password"
                      : "current-password"
                  }
                />
              </label>
              {authMode === "login" && <button type="button" className="auth-forgot" onClick={() => { setError(""); setForgotOpen(true); }}>Forgot password?</button>}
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
    </AuthLayout>
  );
}
