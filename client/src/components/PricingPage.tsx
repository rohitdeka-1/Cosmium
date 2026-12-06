import { useEffect, useState } from "react";
import { api, type SubscriptionPlan } from "../api";
import { getError } from "./Shared";
import { ArrowRight, BookOpen, Check, CircleHelp, Code2, MessageCircle, Sparkles } from "lucide-react";

type Props = { goHome: () => Promise<void> };

export default function PricingPage({ goHome }: Props) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    api<SubscriptionPlan[]>("/credits/plans")
      .then((data) => {
        if (!active) return;
        if (!Array.isArray(data)) {
          setPlans([]);
          setError("Unable to reach the pricing API.");
          return;
        }
        setPlans(data);
      })
      .catch((err) => { if (active) setError(getError(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);
  return (
    <div className="pricing-page content-width">
      <header className="pricing-hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> SIMPLE, FLEXIBLE PRICING</div>
          <h1>Make room for <span>your next idea.</span></h1>
          <p>Explore the plans and choose the space to keep learning.</p>
        </div>
        <div className="pricing-preview"><span className="pricing-preview-dot" /> PRICING PREVIEW <span>Subscriptions coming soon</span></div>
      </header>

      {loading && <p className="pricing-plan-state" role="status">Loading plans…</p>}
      {error && <div className="pricing-plan-state" role="alert">Couldn’t load plans: {error} <button onClick={() => setAttempt((value) => value + 1)}>Try again</button></div>}
      {!loading && !error && plans.length === 0 && <p className="pricing-plan-state">No plans are available right now.</p>}
      <div className="pricing-plans" aria-label="Plans and pricing">
        {plans.map((plan) => (
          <article className={`pricing-card${plan.isFeatured ? " pricing-card-featured" : ""}`} key={plan.tier}>
            <div className="pricing-card-top">
              <div className="pricing-plan-name">{plan.name}{plan.isFeatured && <span className="pricing-badge">A GOOD FIT</span>}</div>
              <p>{plan.description}</p>
            </div>
            <div className="pricing-amount"><span>₹</span>{plan.priceInr.toLocaleString("en-IN")}</div>
            <div className="pricing-allowance"><strong>{plan.creditsAllowance.toLocaleString("en-IN")} credits</strong><span>{plan.periodLabel}</span></div>
            {plan.tier === "FREE" ? (
              <button className="pricing-plan-button pricing-plan-button-free" onClick={() => void goHome()}>Explore your workspace <ArrowRight size={15} /></button>
            ) : (
              <button className={`pricing-plan-button${plan.isFeatured ? " pricing-plan-button-featured" : ""}`} disabled>Coming soon</button>
            )}
            <div className="pricing-card-divider" />
            <div className="pricing-includes">WHAT’S INCLUDED</div>
            <ul>
              {(Array.isArray(plan.features) ? plan.features : []).map((feature) => <li key={feature}><Check size={15} /><span>{feature}</span></li>)}
            </ul>
            <p className="pricing-card-note">{plan.exampleNote}</p>
          </article>
        ))}
      </div>

      <section className="pricing-credits">
        <div className="pricing-credits-heading">
          <div><span className="pricing-section-label">THE LITTLE DETAILS</span><h2>How credits work<span>.</span></h2><p>Use your credits for the things that help you learn.</p></div>
          <div className="pricing-credits-icon"><Sparkles size={20} /></div>
        </div>
        <div className="pricing-credit-list">
          <div className="pricing-credit-row"><span className="pricing-credit-icon"><BookOpen size={17} /></span><div><strong>Create a tutorial</strong><p>Includes your project tour and up to 7 step guides.</p></div><b>100 <small>credits</small></b></div>
          <div className="pricing-credit-row"><span className="pricing-credit-icon"><MessageCircle size={17} /></span><div><strong>Ask your mentor</strong><p>Get help with your code, one question at a time.</p></div><b>10 <small>credits</small></b></div>
          <div className="pricing-credit-row"><span className="pricing-credit-icon"><Code2 size={17} /></span><div><strong>Keep practicing</strong><p>Edit code and revisit saved tutorials whenever you like.</p></div><b>0 <small>credits</small></b></div>
        </div>
        <div className="pricing-credit-foot"><CircleHelp size={15} /> Paid subscriptions are not yet available.</div>
      </section>
      <footer className="pricing-footer"><span>MADE FOR LEARNING BY DOING</span><span>LEARN AT YOUR OWN PACE <span>✳</span></span></footer>
    </div>
  );
}
