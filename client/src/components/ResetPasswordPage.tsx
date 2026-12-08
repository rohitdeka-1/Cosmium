import { useEffect, useState, type FormEvent } from "react";
import { api } from "../api";
import { getError, Logo, Spinner } from "./Shared";

export default function ResetPasswordPage() {
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    // Remove the secret from the address bar after reading it.
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await api("/auth/reset-password", undefined, "POST", { token, password });
      // The server revoked old sessions. Clear any stale session in this browser too.
      try { localStorage.removeItem("cosmium-session"); } catch { /* The server has already revoked the session. */ }
      setComplete(true);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="reset-page">
      <header><a href="/" aria-label="Cosmium home"><Logo /></a></header>
      <section className="auth-card reset-card">
        <h1>{complete ? "Password updated" : "Choose a new password"}</h1>
        {complete ? (
          <><p>Your password has been changed. Please sign in again.</p><a className="primary reset-link-button" href="/workspace?mode=login">Sign in</a></>
        ) : !token ? (
          <><p>This reset link is missing or invalid. Request a new one from the sign-in page.</p><a className="primary reset-link-button" href="/workspace?mode=login">Go to sign in</a></>
        ) : (
          <>
            <p>Enter a password of at least 8 characters.</p>
            <form className="auth-form" onSubmit={(event) => void submit(event)}>
              <label>New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <label>Confirm password<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
              {error && <div className="error-box" role="alert">{error}</div>}
              <button className="primary auth-submit" disabled={loading}>{loading ? <Spinner /> : "Update password"}</button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
