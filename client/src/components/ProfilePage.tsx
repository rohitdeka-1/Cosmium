import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bell, CreditCard, LogOut, Mail, UserRound, X } from "lucide-react";
import type { User } from "../api";
import { getError, initials } from "./Shared";

type Props = {
  user: User;
  updateProfile: (name: string) => Promise<void>;
  logout: () => Promise<void>;
  onClose: () => void;
};

export default function ProfilePage({ user, updateProfile, logout, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState<"account" | "subscription" | "notifications">("account");
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

  return (
    <dialog className="settings-dialog" ref={dialog} aria-labelledby="settings-title" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="settings-layout">
        <aside className="settings-sidebar">
          <div className="settings-user"><span className="avatar">{initials(user.name)}</span><div><strong>{user.name}</strong><small>Account settings</small></div></div>
          <span className="settings-nav-label">YOUR SETTINGS</span>
          <nav aria-label="Settings">
            <button className={section === "account" ? "settings-nav-active" : ""} aria-current={section === "account" ? "page" : undefined} onClick={() => setSection("account")}><UserRound size={17} /> Account</button>
            <button className={section === "subscription" ? "settings-nav-active" : ""} aria-current={section === "subscription" ? "page" : undefined} onClick={() => setSection("subscription")}><CreditCard size={17} /> Manage subscription</button>
            <button className={section === "notifications" ? "settings-nav-active" : ""} aria-current={section === "notifications" ? "page" : undefined} onClick={() => setSection("notifications")}><Bell size={17} /> Manage notifications</button>
          </nav>
          <button className="settings-signout" onClick={() => { void logout().then(onClose); }}><LogOut size={17} /> Sign out</button>
        </aside>
        <section className="settings-content">
          <div className="settings-content-header"><div><span className="settings-kicker">YOUR SETTINGS</span><h1 id="settings-title">{section === "account" ? "Account settings" : section === "subscription" ? "Manage subscription" : "Manage notifications"}</h1><p>{section === "account" ? "Manage the details for your Cosmium account." : section === "subscription" ? "View and manage your subscription." : "Choose how you hear from Cosmium."}</p></div><button className="settings-close" onClick={() => dialog.current?.close()} aria-label="Close settings" title="Close settings"><X size={20} /><small>ESC</small></button></div>
          {section === "account" ? <div className="settings-account-card"><div className="settings-account-banner" /><div className="settings-account-identity"><span className="avatar settings-large-avatar">{initials(user.name)}</span><div><h2>{user.name}</h2><p>{user.email}</p></div></div>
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
          </div> : <div className="settings-unavailable">
            <span className="settings-unavailable-icon">{section === "subscription" ? <CreditCard size={21} /> : <Bell size={21} />}</span>
            <h2>{section === "subscription" ? "Subscriptions are coming soon" : "Notification settings are coming soon"}</h2>
            <p>{section === "subscription" ? "You’ll be able to manage your subscription here when paid plans are available." : "You’ll be able to manage your notification preferences here when notifications are available."}</p>
          </div>}
        </section>
      </div>
    </dialog>
  );
}
