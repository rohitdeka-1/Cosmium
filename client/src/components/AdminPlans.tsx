import { useEffect, useState, type FormEvent } from "react";
import { Pencil, RefreshCw } from "lucide-react";
import { api, type SubscriptionPlan } from "../api";
import { getError } from "./Shared";

type PlanDraft = Omit<SubscriptionPlan, "features"> & { features: string };
const draftFor = (plan: SubscriptionPlan): PlanDraft => ({ ...plan, features: plan.features.join("\n") });

export default function AdminPlans({ token }: { token: string }) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true); setError("");
    try { setPlans(await api<SubscriptionPlan[]>("/admin/plans", token)); }
    catch (err) { setError(getError(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [token]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const features = draft.features.split("\n").map((feature) => feature.trim()).filter(Boolean);
    if (!features.length) { setError("Add at least one feature."); return; }
    setSaving(true); setError(""); setNotice("");
    try {
      const updated = await api<SubscriptionPlan>(`/admin/plans/${draft.tier}`, token, "PATCH", {
        name: draft.name, description: draft.description, priceInr: draft.priceInr,
        creditsAllowance: draft.creditsAllowance, periodLabel: draft.periodLabel,
        features, exampleNote: draft.exampleNote, isFeatured: draft.isFeatured,
        isActive: draft.isActive, sortOrder: draft.sortOrder,
      });
      setPlans((current) => current.map((plan) => plan.tier === updated.tier ? updated : plan).sort((a, b) => a.sortOrder - b.sortOrder));
      setDraft(null); setNotice(`${updated.name} has been updated.`);
    } catch (err) { setError(getError(err)); }
    finally { setSaving(false); }
  }
  return <section className="admin-card admin-plans">
    <div className="admin-card-header"><div><span className="admin-section-label">PLAN CATALOG</span><h2>Subscription plans</h2><p>Manage the prices, allowances and details shown on the pricing page. Changes do not alter existing balances.</p></div><button className="admin-refresh" onClick={() => void load()} disabled={loading || saving}><RefreshCw size={15} /> Refresh</button></div>
    {error && <div className="admin-alert admin-plan-feedback" role="alert">{error}</div>}
    {notice && <p className="admin-success admin-plan-feedback" role="status">{notice}</p>}
    {loading ? <div className="admin-state" role="status">Loading plans…</div> : <div className="admin-plan-catalog">{plans.map((plan) => <article key={plan.tier} className="admin-catalog-item"><div><div className="admin-catalog-title"><h3>{plan.name}</h3><span className={plan.isActive ? "admin-plan-status active" : "admin-plan-status"}>{plan.isActive ? "Visible" : "Hidden"}</span>{plan.isFeatured && <span className="admin-plan-status featured">Featured</span>}</div><p>{plan.description}</p><div className="admin-catalog-meta"><span>₹{plan.priceInr.toLocaleString("en-IN")} <small>{plan.periodLabel}</small></span><span>{plan.creditsAllowance.toLocaleString("en-IN")} credits</span><span>Order {plan.sortOrder}</span></div></div><button className="admin-manage" onClick={() => { setDraft(draftFor(plan)); setError(""); setNotice(""); }}><Pencil size={14} /> Edit</button></article>)}{plans.length === 0 && <div className="admin-empty">No plans found.</div>}</div>}
    {draft && <form className="admin-plan-editor" onSubmit={save}><div className="admin-card-header"><div><span className="admin-section-label">EDIT {draft.tier}</span><h2>Edit plan details</h2><p>Only visible plans appear on the pricing page.</p></div><button type="button" className="admin-text-button" disabled={saving} onClick={() => { setDraft(null); setError(""); }}>Cancel</button></div>
      <div className="admin-plan-fields">
        <label>Name<input required maxLength={50} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
        <label>Price (₹)<input required type="number" min="0" step="1" value={draft.priceInr} onChange={(e) => setDraft({ ...draft, priceInr: e.target.valueAsNumber })} /></label>
        <label>Credit allowance<input required type="number" min="0" step="1" value={draft.creditsAllowance} onChange={(e) => setDraft({ ...draft, creditsAllowance: e.target.valueAsNumber })} /></label>
        <label>Period label<input required maxLength={40} value={draft.periodLabel} onChange={(e) => setDraft({ ...draft, periodLabel: e.target.value })} /></label>
        <label>Display order<input required type="number" min="0" step="1" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: e.target.valueAsNumber })} /></label>
        <label className="admin-plan-wide">Description<input required maxLength={200} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
        <label className="admin-plan-wide">Features <small>One per line</small><textarea required rows={4} value={draft.features} onChange={(e) => setDraft({ ...draft, features: e.target.value })} /></label>
        <label className="admin-plan-wide">Closing note<input required maxLength={160} value={draft.exampleNote} onChange={(e) => setDraft({ ...draft, exampleNote: e.target.value })} /></label>
      </div>
      <div className="admin-plan-toggles"><label className="admin-checkbox"><input type="checkbox" checked={draft.isActive} onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })} /> Visible on pricing page</label><label className="admin-checkbox"><input type="checkbox" checked={draft.isFeatured} onChange={(e) => setDraft({ ...draft, isFeatured: e.target.checked })} /> Highlight this plan</label></div>
      <button className="admin-plan-save" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
    </form>}
  </section>;
}
