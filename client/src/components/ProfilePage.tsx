import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Bell, BookOpen, Code2, CreditCard, LogOut, Mail, MessageCircle, Sparkles, UserRound, X } from "lucide-react";
import { api, type CreditUsage, type PlanTier, type User } from "../api";
import { getError, initials } from "./Shared";

type ProfileSection = "account" | "subscription" | "notifications";

type Props = {
  user: User;
  token: string;
  initialSection?: ProfileSection;
  updateProfile: (name: string) => Promise<void>;
  goPricing: () => Promise<void>;
  logout: () => Promise<void>;
  onClose: () => void;
};

const PLAN_MAX_CREDITS: Record<PlanTier, number> = {
  FREE: 200,
  LEARNER: 500,
  SCHOLAR: 1200,
  MASTER: 2600,
};

const PLAN_LABELS: Record<PlanTier, string> = {
  FREE: "Free",
  LEARNER: "Learner",
  SCHOLAR: "Scholar",
  MASTER: "Master",
};

function formatReason(reason: string): string {
  if (reason === "TUTORIAL_SETUP") return "Created a tutorial";
  if (reason === "TUTORIAL_SETUP_REFUND") return "Tutorial setup refund";
  if (reason === "MENTOR_QUESTION") return "Asked your mentor";
  if (reason === "MENTOR_QUESTION_REFUND") return "Mentor question refund";
  if (reason === "ADMIN_RECHARGE_REFILL") return "Plan credit refill";
  if (reason === "ADMIN_RECHARGE_TOPUP") return "Credit top-up";
  if (reason.startsWith("MONTHLY_CREDIT_RESET_")) return "Monthly credit reset";
  if (reason.startsWith("ADMIN_PLAN_CHANGE_")) return "Plan updated";
  return reason.replace(/_/g, " ").toLowerCase();
}

export default function ProfilePage({ user, token, initialSection = "account", updateProfile, goPricing, logout, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState<ProfileSection>(initialSection);
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<CreditUsage | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageError, setUsageError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    const root = document.documentElement;
    const body = document.body;
    const rootOverflow = root.style.overflow;
    const bodyOverflow = body.style.overflow;
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (element && !element.open) element.showModal();
    return () => {
      root.style.overflow = rootOverflow;
      body.style.overflow = bodyOverflow;
    };
  }, []);

  useEffect(() => {
    if (section !== "subscription" || !token) return;
    let active = true;
    setUsageLoading(true);
    setUsageError("");
    api<CreditUsage>("/credits/me", token)
      .then((data) => { if (active) setUsage(data); })
      .catch((err) => { if (active) setUsageError(getError(err)); })
      .finally(() => { if (active) setUsageLoading(false); });
    return () => { active = false; };
  }, [section, token]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);
    try {
      await updateProfile(name.trim());
      setName(name.trim());
      setMessage("Your profile has been updated.");
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  const activePlan = usage?.plan ?? user.plan ?? "FREE";
  const balance = usage?.creditsBalance ?? user.creditsBalance ?? 200;
  const maxCredits = Math.max(PLAN_MAX_CREDITS[activePlan], balance, 1);
  const pct = Math.min(100, Math.max(0, Math.round((balance / maxCredits) * 100)));
  const meterTone = balance <= 10 ? "danger" : pct <= 30 ? "warn" : "healthy";

  return (
    <dialog className="settings-dialog" ref={dialog} aria-labelledby="settings-title" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="settings-layout">
        <aside className="settings-sidebar">
          <div className="settings-user"><span className="avatar">{initials(user.name)}</span><div><strong>{user.name}</strong><small>Account settings</small></div></div>
          <span className="settings-nav-label">YOUR SETTINGS</span>
          <nav aria-label="Settings">
            <button className={section === "account" ? "settings-nav-active" : ""} aria-current={section === "account" ? "page" : undefined} onClick={() => setSection("account")}><UserRound size={17} /> Account</button>
            <button className={section === "subscription" ? "settings-nav-active" : ""} aria-current={section === "subscription" ? "page" : undefined} onClick={() => setSection("subscription")}><CreditCard size={17} /> Credits &amp; Plan</button>
            <button className={section === "notifications" ? "settings-nav-active" : ""} aria-current={section === "notifications" ? "page" : undefined} onClick={() => setSection("notifications")}><Bell size={17} /> Manage notifications</button>
          </nav>
          <button className="settings-signout" onClick={() => { void logout().then(onClose); }}><LogOut size={17} /> Sign out</button>
        </aside>
        <section className="settings-content">
          <div className="settings-content-header"><div><span className="settings-kicker">YOUR SETTINGS</span><h1 id="settings-title">{section === "account" ? "Account settings" : section === "subscription" ? "Credits & Plan" : "Manage notifications"}</h1><p>{section === "account" ? "Manage the details for your Cosmium account." : section === "subscription" ? "Track your remaining credits, usage costs, and plan allowance." : "Choose how you hear from Cosmium."}</p></div><button className="settings-close" onClick={() => dialog.current?.close()} aria-label="Close settings" title="Close settings"><X size={20} /><small>ESC</small></button></div>
          {section === "account" ? (
            <div className="settings-account-card"><div className="settings-account-banner" /><div className="settings-account-identity"><span className="avatar settings-large-avatar">{initials(user.name)}</span><div><h2>{user.name}</h2><p>{user.email}</p></div></div>
              <form className="settings-form" onSubmit={save}>
                <label htmlFor="profile-name">Display name</label>
                <input id="profile-name" value={name} onChange={(event) => { setName(event.target.value); setMessage(""); setError(""); }} minLength={2} maxLength={50} required autoComplete="name" />
                <label htmlFor="profile-email">Email address</label>
                <div className="settings-email"><Mail size={16} /><input id="profile-email" value={user.email} readOnly /></div>
                <p className="settings-hint">Your email is used to sign in.</p>
                {error && <p className="settings-feedback settings-error" role="alert">{error}</p>}
                {message && <p className="settings-feedback" role="status">{message}</p>}
                <button className="settings-save" type="submit" disabled={saving || name.trim() === user.name}>{saving ? "Saving…" : "Save changes"}</button>
              </form>
            </div>
          ) : section === "subscription" ? (
            <div className="credits-panel">
              {usageError && <p className="settings-feedback settings-error" role="alert">{usageError}</p>}

              <div className="credits-hero-card">
                <div className="credits-hero-top">
                  <div>
                    <span className="credits-plan-pill"><Sparkles size={13} /> {PLAN_LABELS[activePlan]} Plan</span>
                    <div className="credits-balance-row">
                      <strong>{balance.toLocaleString()}</strong>
                      <span>/ {maxCredits.toLocaleString()} credits remaining</span>
                    </div>
                  </div>
                  <button
                    className="credits-upgrade-btn"
                    onClick={() => {
                      dialog.current?.close();
                      void goPricing();
                    }}
                  >
                    View plans <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="credits-bar-track" role="progressbar" aria-valuenow={balance} aria-valuemin={0} aria-valuemax={maxCredits}>
                  <div className={`credits-bar-fill ${meterTone}`} style={{ width: `${pct}%` }} />
                </div>

                <div className="credits-hero-meta">
                  <span>{pct}% available</span>
                  <span>
                    {activePlan === "FREE"
                      ? "One-time starter allowance"
                      : usage?.creditsResetAt
                        ? `Resets on ${new Date(usage.creditsResetAt).toLocaleDateString()}`
                        : "Monthly credit allowance"}
                  </span>
                </div>
              </div>

              <div className="credits-costs-grid">
                <div className="credits-cost-item">
                  <BookOpen size={16} />
                  <div>
                    <strong>Create tutorial</strong>
                    <small>{usage?.costs.tutorialSetup ?? 100} credits</small>
                  </div>
                </div>
                <div className="credits-cost-item">
                  <MessageCircle size={16} />
                  <div>
                    <strong>Ask mentor</strong>
                    <small>{usage?.costs.mentorQuestion ?? 10} credits</small>
                  </div>
                </div>
                <div className="credits-cost-item">
                  <Code2 size={16} />
                  <div>
                    <strong>Edit &amp; run code</strong>
                    <small>Free (0 credits)</small>
                  </div>
                </div>
              </div>

              <div className="credits-history-card">
                <div className="credits-history-head">
                  <h2>Recent credit activity</h2>
                  {usageLoading && <span>Refreshing…</span>}
                </div>
                {usage?.transactions?.length ? (
                  <ul className="credits-tx-list">
                    {usage.transactions.slice(0, 8).map((tx) => (
                      <li key={tx.id} className="credits-tx-row">
                        <div>
                          <strong>{formatReason(tx.reason)}</strong>
                          <small>{new Date(tx.createdAt).toLocaleString()}</small>
                        </div>
                        <span className={`credits-tx-amount ${tx.amount >= 0 ? "positive" : "negative"}`}>
                          {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="credits-empty">
                    {usageLoading ? "Loading activity…" : "No credit activity yet. Start a tutorial to see usage here."}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="settings-unavailable">
              <span className="settings-unavailable-icon"><Bell size={21} /></span>
              <h2>Notification settings are coming soon</h2>
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
}
