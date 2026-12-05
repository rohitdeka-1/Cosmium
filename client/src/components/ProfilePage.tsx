import { useState, type FormEvent } from "react";
import { ArrowRight, CreditCard, FolderOpen, LogOut, Mail, UserRound } from "lucide-react";
import type { User } from "../api";
import { getError, initials } from "./Shared";

type Props = {
  user: User;
  projectCount: number;
  updateProfile: (name: string) => Promise<void>;
  goHome: () => Promise<void>;
  goPricing: () => Promise<void>;
  logout: () => Promise<void>;
};

export default function ProfilePage({ user, projectCount, updateProfile, goHome, goPricing, logout }: Props) {
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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
    <div className="profile-page content-width">
      <div className="profile-page-heading">
        <div className="eyebrow"><span className="eyebrow-dot" /> YOUR SPACE</div>
        <h1>Your profile<span>.</span></h1>
        <p>Manage your account and make this space your own.</p>
      </div>
      <div className="profile-page-grid">
        <div className="profile-page-main">
          <section className="profile-card profile-identity">
            <span className="avatar profile-large-avatar">{initials(user.name)}</span>
            <div><span className="profile-label">PERSONAL WORKSPACE</span><h2>{user.name}</h2><p>{user.email}</p></div>
          </section>
          <section className="profile-card profile-details">
            <div className="profile-section-heading"><span className="profile-section-icon"><UserRound size={19} /></span><div><h2>Account details</h2><p>Update how your name appears in Cosmium.</p></div></div>
            <form onSubmit={save}>
              <label htmlFor="profile-name">Display name</label>
              <input id="profile-name" value={name} onChange={(event) => { setName(event.target.value); setMessage(""); setError(""); }} minLength={2} maxLength={50} required autoComplete="name" />
              <label htmlFor="profile-email">Email address</label>
              <div className="profile-email"><Mail size={16} /><input id="profile-email" value={user.email} readOnly /></div>
              <p className="profile-field-hint">Your email is used to sign in.</p>
              {error && <p className="profile-feedback profile-feedback-error" role="alert">{error}</p>}
              {message && <p className="profile-feedback" role="status">{message}</p>}
              <button className="profile-save" type="submit" disabled={saving || name.trim() === user.name}>{saving ? "Saving…" : "Save changes"}</button>
            </form>
          </section>
        </div>
        <aside className="profile-card profile-options">
          <span className="profile-label">YOUR ACCOUNT</span>
          <h2>Quick actions</h2>
          <p>Pick up where you left off.</p>
          <div className="profile-action-list">
            <button onClick={() => void goHome()}><span className="profile-action-icon"><FolderOpen size={17} /></span><span><strong>My projects</strong><small>{projectCount} {projectCount === 1 ? "project" : "projects"}</small></span><ArrowRight size={16} /></button>
            <button onClick={() => void goPricing()}><span className="profile-action-icon"><CreditCard size={17} /></span><span><strong>Plans and pricing</strong><small>Explore available plans</small></span><ArrowRight size={16} /></button>
            <button onClick={() => void logout()}><span className="profile-action-icon"><LogOut size={17} /></span><span><strong>Sign out</strong><small>Leave this workspace</small></span><ArrowRight size={16} /></button>
          </div>
        </aside>
      </div>
    </div>
  );
}
