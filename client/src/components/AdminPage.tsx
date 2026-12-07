import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Activity, ArrowDownLeft, ArrowUpRight, Coins, FolderCode, RefreshCw, Search, ShieldCheck, Users, X } from "lucide-react";
import { api } from "../api";
import { getError, initials } from "./Shared";
import AdminPlans from "./AdminPlans";

const OWNER_EMAIL = "alkardorhd@gmail.com";
type Plan = "FREE" | "LEARNER" | "SCHOLAR" | "MASTER";
type AdminUser = { id: string; name: string; email: string; role: string; plan: Plan; creditsBalance: number; isBanned: boolean; bannedAt?: string | null; banReason?: string | null; createdAt: string; _count: { projects: number } };
type Overview = { totalUsers: number; totalProjects: number; totalCreditsSpent: number; usersByPlan: Record<string, number> };
type Transaction = { id: string; amount: number; balanceAfter: number; reason: string; createdAt: string; user: { name: string; email: string; plan: Plan } };
const plans: Plan[] = ["FREE", "LEARNER", "SCHOLAR", "MASTER"];
const number = (value: number) => new Intl.NumberFormat().format(value);
const date = (value: string) => new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function AdminPage({ token, currentUserEmail = "", currentUserId = "" }: { token: string; currentUserEmail?: string; currentUserId?: string }) {
  const isOwner = currentUserEmail.toLowerCase() === OWNER_EMAIL;
  const drawer = useRef<HTMLDialogElement>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [tab, setTab] = useState<"overview" | "users" | "activity" | "plans">("overview");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [plan, setPlan] = useState<Plan>("FREE");
  const [resetCredits, setResetCredits] = useState(false);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [banReason, setBanReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [summary, members, activity] = await Promise.all([
        api<Overview>("/admin/overview", token),
        api<AdminUser[]>("/admin/users", token),
        api<Transaction[]>("/admin/transactions", token),
      ]);
      setOverview(summary); setUsers(members); setTransactions(activity);
    } catch (err) { setError(getError(err)); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (selected && drawer.current && !drawer.current.open) drawer.current.showModal();
  }, [selected]);

  function selectUser(user: AdminUser) {
    setSelected(user); setPlan(user.plan); setResetCredits(false); setAmount(""); setReason(""); setBanReason(""); setFeedback(""); setError("");
  }
  async function changePlan(event: FormEvent) {
    event.preventDefault();
    if (!selected || (plan === selected.plan && !resetCredits)) return;
    if (!window.confirm(`Change ${selected.name}'s plan to ${plan}${resetCredits ? " and reset their credit balance to the plan allowance" : " while keeping their current credit balance"}?`)) return;
    setSaving(true); setError(""); setFeedback("");
    try {
      const updated = await api<Partial<AdminUser>>(`/admin/users/${selected.id}/plan`, token, "PATCH", { plan, resetCredits });
      setSelected({ ...selected, ...updated }); setFeedback("Plan updated."); await load();
    } catch (err) { setError(getError(err)); }
    finally { setSaving(false); }
  }
  async function adjustCredits(event: FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    if (!selected || !Number.isSafeInteger(value) || value === 0 || reason.trim().length < 2) return;
    if (!window.confirm(`${value > 0 ? "Add" : "Remove"} ${number(Math.abs(value))} credits ${value > 0 ? "to" : "from"} ${selected.name}?`)) return;
    setSaving(true); setError(""); setFeedback("");
    try {
      const updated = await api<Partial<AdminUser>>(`/admin/users/${selected.id}/credits`, token, "POST", { amount: value, reason: reason.trim() });
      setSelected({ ...selected, ...updated }); setAmount(""); setReason(""); setFeedback("Credit balance updated."); await load();
    } catch (err) { setError(getError(err)); }
    finally { setSaving(false); }
  }
  async function toggleBan(banned: boolean) {
    if (!selected) return;
    const actionLabel = banned ? "ban" : "unban";
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${selected.name} (${selected.email})?`)) return;
    setSaving(true); setError(""); setFeedback("");
    try {
      const updated = await api<Partial<AdminUser>>(`/admin/users/${selected.id}/ban`, token, "PATCH", {
        banned,
        ...(banned && banReason.trim() ? { reason: banReason.trim() } : {}),
      });
      setSelected({ ...selected, ...updated });
      setBanReason("");
      setFeedback(banned ? "User banned and active sessions revoked." : "User unbanned.");
      await load();
    } catch (err) { setError(getError(err)); }
    finally { setSaving(false); }
  }
  async function deleteAccount() {
    if (!selected) return;
    if (!window.confirm(`Permanently delete ${selected.name} (${selected.email}) and all of their projects and credit history? This cannot be undone.`)) return;
    setSaving(true); setError(""); setFeedback("");
    try {
      await api(`/admin/users/${selected.id}`, token, "DELETE");
      drawer.current?.close();
      setSelected(null);
      await load();
    } catch (err) { setError(getError(err)); }
    finally { setSaving(false); }
  }
  const filteredUsers = users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(search.trim().toLowerCase()));
  const displayedUsers = tab === "overview" ? users.slice(0, 5) : filteredUsers;

  return <div className="admin-page content-width">
    <header className="admin-header"><div><div className="admin-eyebrow"><ShieldCheck size={15} /> ADMINISTRATION</div><h1>Admin panel<span>.</span></h1><p>Keep a clear view of your learning community.</p></div><button className="admin-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15} /> Refresh</button></header>
    <nav className="admin-tabs" aria-label="Admin sections">{([["overview", "Overview"], ["users", "Users"], ["activity", "Credit activity"], ["plans", "Plans"]] as const).map(([key, label]) => <button key={key} className={tab === key ? "active" : ""} aria-current={tab === key ? "page" : undefined} onClick={() => { setTab(key); setSelected(null); setError(""); }}>{label}</button>)}</nav>
    {error && <div className="admin-alert" role="alert">{error}</div>}
    {loading && !overview ? <div className="admin-state" role="status">Loading admin data…</div> : overview && <>
      {tab === "overview" && <div className="admin-metrics">
        <article><span className="admin-metric-icon purple"><Users size={19} /></span><div><small>TOTAL USERS</small><strong>{number(overview.totalUsers)}</strong><p>Registered accounts</p></div></article>
        <article><span className="admin-metric-icon blue"><FolderCode size={19} /></span><div><small>LEARNING PROJECTS</small><strong>{number(overview.totalProjects)}</strong><p>Created across Cosmium</p></div></article>
        <article><span className="admin-metric-icon peach"><Coins size={19} /></span><div><small>CREDITS SPENT</small><strong>{number(overview.totalCreditsSpent)}</strong><p>All-time credit usage</p></div></article>
      </div>}
      {(tab === "overview" || tab === "users") && <div className="admin-grid"><section className="admin-card admin-users"><div className="admin-card-header"><div><span className="admin-section-label">YOUR COMMUNITY</span><h2>{tab === "overview" ? "Recent users" : "Users"}</h2><p>{tab === "overview" ? "The latest accounts to join." : "Find an account and manage its plan or credits."}</p></div>{tab === "overview" && <button className="admin-text-button" onClick={() => setTab("users")}>View all →</button>}</div>
        {tab === "users" && <label className="admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or email" aria-label="Search users" /></label>}
        <div className="admin-table-scroll"><table><thead><tr><th>USER</th><th>PLAN</th><th>CREDITS</th><th>PROJECTS</th><th>JOINED</th><th><span className="admin-sr-only">Actions</span></th></tr></thead><tbody>{displayedUsers.map((user) => <tr key={user.id}><td><div className="admin-user-cell"><span className="admin-user-avatar">{initials(user.name)}</span><span><strong>{user.name}{user.isBanned && <span className="admin-banned-badge">Banned</span>}</strong><small>{user.email}</small></span></div></td><td><span className="admin-plan">{user.plan.toLowerCase()}</span></td><td>{number(user.creditsBalance)}</td><td>{number(user._count.projects)}</td><td>{date(user.createdAt)}</td><td><button className="admin-manage" onClick={() => selectUser(user)}>Manage</button></td></tr>)}</tbody></table></div>
        {displayedUsers.length === 0 && <div className="admin-empty">{search ? "No users match your search." : "No users yet."}</div>}
      </section>
      {tab === "overview" && <aside className="admin-card admin-plan-card"><span className="admin-section-label">AT A GLANCE</span><h2>Plans</h2><p>Accounts by current plan.</p><div className="admin-plan-list">{plans.map((item) => <div key={item}><span><i className={`admin-plan-dot ${item.toLowerCase()}`} />{item.toLowerCase()}</span><strong>{number(overview.usersByPlan[item] || 0)}</strong></div>)}</div></aside>}</div>}
      {tab === "plans" && <AdminPlans token={token} />}
      {tab === "activity" && <section className="admin-card"><div className="admin-card-header"><div><span className="admin-section-label">CREDIT HISTORY</span><h2>Recent activity</h2><p>The latest 50 credit transactions.</p></div><Activity size={19} /></div><div className="admin-table-scroll"><table><thead><tr><th>USER</th><th>REASON</th><th>AMOUNT</th><th>BALANCE AFTER</th><th>DATE</th></tr></thead><tbody>{transactions.map((item) => <tr key={item.id}><td><div className="admin-user-cell"><span className="admin-user-avatar">{initials(item.user.name)}</span><span><strong>{item.user.name}</strong><small>{item.user.email}</small></span></div></td><td className="admin-reason">{item.reason.replaceAll("_", " ")}</td><td className={item.amount < 0 ? "admin-negative" : "admin-positive"}>{item.amount < 0 ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}{item.amount > 0 ? "+" : ""}{number(item.amount)}</td><td>{number(item.balanceAfter)}</td><td>{date(item.createdAt)}</td></tr>)}</tbody></table></div>{transactions.length === 0 && <div className="admin-empty">No credit transactions yet.</div>}</section>}
    </>}
    {selected && <dialog ref={drawer} className="admin-drawer" aria-labelledby="admin-manage-title" onClose={() => setSelected(null)} onCancel={(event) => { if (saving) event.preventDefault(); }} onClick={(event) => { if (event.target === event.currentTarget && !saving) event.currentTarget.close(); }}><div className="admin-drawer-head"><div><span className="admin-section-label">MANAGE ACCOUNT</span><h2 id="admin-manage-title">{selected.name}</h2><p>{selected.email}</p></div><button className="admin-close" aria-label="Close account details" disabled={saving} onClick={() => drawer.current?.close()}><X size={19} /></button></div><div className="admin-balance"><span>Current balance</span><strong>{number(selected.creditsBalance)} <small>credits</small></strong></div>
      {feedback && <p className="admin-success" role="status">{feedback}</p>}
      <form className="admin-form" onSubmit={changePlan}><h3>Plan</h3><p>Choose a plan for this account.</p><label htmlFor="admin-plan">Plan tier</label><select id="admin-plan" value={plan} onChange={(event) => setPlan(event.target.value as Plan)}>{plans.map((item) => <option key={item} value={item}>{item}</option>)}</select><label className="admin-checkbox"><input type="checkbox" checked={resetCredits} onChange={(event) => setResetCredits(event.target.checked)} /> Reset credits to the plan allowance</label><button type="submit" disabled={saving || (plan === selected.plan && !resetCredits)}>Update plan</button></form>
      <form className="admin-form" onSubmit={adjustCredits}><h3>Adjust credits</h3><p>Use a negative amount to remove credits. Balances cannot go below zero.</p><label htmlFor="admin-amount">Amount</label><input id="admin-amount" type="number" step="1" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="e.g. 100 or -50" /><label htmlFor="admin-reason">Reason</label><input id="admin-reason" required minLength={2} maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why are credits being adjusted?" /><button type="submit" disabled={saving || !amount || Number(amount) === 0 || reason.trim().length < 2}>Update credits</button></form>
      <div className="admin-form">
        <h3>Access &amp; moderation</h3>
        {selected.isBanned ? (
          <>
            <div className="admin-ban-notice">
              <strong>Account banned</strong>
              {selected.bannedAt && <span> on {date(selected.bannedAt)}</span>}
              {selected.banReason && <p>Reason: {selected.banReason}</p>}
            </div>
            {!isOwner && <p>Only the owner ({OWNER_EMAIL}) can unban accounts.</p>}
            <button type="button" className="admin-unban-btn" disabled={saving || !isOwner} onClick={() => void toggleBan(false)}>Unban user</button>
          </>
        ) : (
          <>
            <p>Banning immediately revokes active sessions and prevents login or re-registration.</p>
            <label htmlFor="admin-ban-reason">Ban reason (optional)</label>
            <input id="admin-ban-reason" maxLength={300} value={banReason} onChange={(event) => setBanReason(event.target.value)} placeholder="e.g. Abuse of free credits" />
            <button type="button" className="admin-danger-btn" disabled={saving || selected.id === currentUserId || selected.email.toLowerCase() === OWNER_EMAIL} onClick={() => void toggleBan(true)}>Ban user</button>
          </>
        )}
      </div>
      <div className="admin-form">
        <h3>Delete account</h3>
        <p>Permanently removes this user, their projects, and credit transactions.</p>
        <button type="button" className="admin-danger-btn" disabled={saving || selected.id === currentUserId || selected.email.toLowerCase() === OWNER_EMAIL} onClick={() => void deleteAccount()}>Delete user permanently</button>
      </div>
      {error && <div className="admin-alert" role="alert">{error}</div>}
    </dialog>}
  </div>;
}
