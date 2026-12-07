import { useEffect, useState } from "react";
import { ArrowLeft, LogOut, ShieldCheck } from "lucide-react";
import { api, logoutSession, type User } from "../api";
import { getError, Logo } from "./Shared";
import AdminPage from "./AdminPage";

type Session = { token: string; user: User };
function storedSession(): Session | null {
  try { return JSON.parse(localStorage.getItem("cosmium-session") || "null") as Session | null; }
  catch { return null; }
}

export default function AdminPortal() {
  const [session, setSession] = useState<Session | null>(storedSession);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const refreshed = (event: Event) => {
      const detail = (event as CustomEvent<{ previousToken: string; session: Session }>).detail;
      setSession((current) => current?.token === detail.previousToken ? detail.session : current);
    };
    const expired = (event: Event) => {
      const token = (event as CustomEvent<{ token: string }>).detail?.token;
      setSession((current) => {
        if (current?.token !== token) return current;
        localStorage.removeItem("cosmium-session");
        return null;
      });
      setVerified(false);
    };
    window.addEventListener("cosmium-session-refreshed", refreshed);
    window.addEventListener("cosmium-session-expired", expired);
    return () => { window.removeEventListener("cosmium-session-refreshed", refreshed); window.removeEventListener("cosmium-session-expired", expired); };
  }, []);

  useEffect(() => {
    if (!session?.token) { window.location.assign("/workspace?mode=login"); return; }
    let active = true;
    setVerified(false);
    setError("");
    void api<User>("/auth/me", session.token).then((user) => {
      if (!active) return;
      const current = storedSession();
      if (!current || current.user.id !== user.id) return;
      const updated = { ...current, user };
      localStorage.setItem("cosmium-session", JSON.stringify(updated));
      setSession(updated);
      setVerified(true);
    }).catch((err) => { if (active) setError(getError(err)); });
    return () => { active = false; };
  }, [session?.token, attempt]);

  async function signOut() {
    await logoutSession(storedSession()?.token);
    localStorage.removeItem("cosmium-session");
    window.location.assign("/workspace?mode=login");
  }

  if (!session) return <div className="workspace-loading" role="status">Redirecting to sign in…</div>;
  if (error) return <div className="admin-access-state"><ShieldCheck size={28} /><h1>Couldn’t verify your account</h1><p role="alert">{error}</p><button onClick={() => setAttempt((value) => value + 1)}>Try again</button><a href="/workspace?mode=login">Go to sign in</a></div>;
  if (!verified) return <div className="workspace-loading" role="status">Checking admin access…</div>;
  if (session.user.role !== "ADMIN") return <div className="admin-access-state"><ShieldCheck size={28} /><h1>Admin access required</h1><p>This account does not have permission to open the admin panel.</p><a href="/workspace">Return to workspace</a><button onClick={() => void signOut()}>Sign in with another account</button></div>;

  return <div className="admin-portal"><header className="admin-portal-header"><a href="/" className="public-logo" aria-label="Cosmium home"><Logo /></a><span className="admin-portal-badge"><ShieldCheck size={14} /> ADMIN</span><div className="admin-portal-actions"><a href="/workspace"><ArrowLeft size={15} /> Workspace</a><span>{session.user.name}</span><button onClick={() => void signOut()}><LogOut size={15} /> Sign out</button></div></header><main><AdminPage token={session.token} currentUserEmail={session.user.email} currentUserId={session.user.id} /></main></div>;
}
