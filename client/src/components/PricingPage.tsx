import { useEffect, useRef, useState, type FormEvent } from "react";
import { load } from "@cashfreepayments/cashfree-js";
import { api, type PlanTier, type SubscriptionPlan } from "../api";
import { getError } from "./Shared";
import { ArrowRight, BookOpen, Check, CircleHelp, Code2, MessageCircle, Sparkles } from "lucide-react";

const PLAN_RANK: Record<PlanTier, number> = {
  FREE: 0,
  LEARNER: 1,
  SCHOLAR: 2,
  MASTER: 3,
};

type Props = {
  embedded?: boolean;
  goHome: () => Promise<void>;
  token?: string;
  currentPlan?: PlanTier;
  onPaymentSuccess?: () => Promise<void>;
};

export default function PricingPage({ embedded = false, goHome, token, currentPlan, onPaymentSuccess }: Props) {
  const Heading = embedded ? "h2" : "h1";
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [payingTier, setPayingTier] = useState<PlanTier | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const billingDialog = useRef<HTMLDialogElement>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (selectedPlan && !billingDialog.current?.open) billingDialog.current?.showModal();
  }, [selectedPlan]);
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
  function choosePlan(plan: SubscriptionPlan) {
    if (!token) {
      sessionStorage.setItem("cosmium-open-pricing", "true");
      window.location.assign("/workspace?mode=register");
      return;
    }
    setPaymentError("");
    setPaymentMessage("");
    setSelectedPlan(plan);
  }
  async function startCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const plan = selectedPlan;
    if (!plan || !token || payingTier) return;
    if (customerName.trim().length < 2 || billingAddress.trim().length < 10) {
      setPaymentError("Please enter your full name and billing address.");
      return;
    }
    setPaymentError("");
    setPayingTier(plan.tier);
    try {
      const order = await api<{
        orderId: string;
        paymentSessionId: string;
        mode: "sandbox" | "production";
      }>("/payments/create-order", token, "POST", {
        planTier: plan.tier,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        billingAddress: billingAddress.trim(),
      });

      const cashfree = await load({ mode: order.mode });
      if (!cashfree) {
        throw new Error("Unable to load Cashfree checkout.");
      }
      billingDialog.current?.close();
      if (order.mode === "sandbox") {
        setPaymentMessage("Test checkout: no real payment will be collected.");
      }

      const result = await cashfree.checkout({
        paymentSessionId: order.paymentSessionId,
        redirectTarget: "_self",
      });

      if (result?.error) {
        throw new Error(result.error.message || "Payment was cancelled or failed.");
      }
      if (result?.redirect) {
        return;
      }

      const verification = await api<{
        status: string;
        planTier: PlanTier;
        creditsAdded?: number;
      }>("/payments/verify", token, "POST", { orderId: order.orderId });

      if (verification.status === "PAID") {
        await onPaymentSuccess?.();
        setPaymentMessage(
          `Payment verified! Your ${plan.name} plan is active and ${(verification.creditsAdded ?? 0).toLocaleString("en-IN")} credits were added.`,
        );
      } else {
        setPaymentError(`Payment status: ${verification.status}. If money was deducted, contact support with order ${order.orderId} before paying again.`);
      }
    } catch (err) {
      setPaymentError(getError(err));
    } finally {
      setPayingTier(null);
    }
  }

  return (
    <div className="pricing-page content-width">
      <header className="pricing-hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> SIMPLE, FLEXIBLE PRICING</div>
          <Heading>Make room for <span>your next idea.</span></Heading>
          <p>Explore the plans and choose the space to keep learning.</p>
        </div>
        <div className="pricing-preview">
          <span className="pricing-preview-dot" /> SECURE CHECKOUT
          <span className="pricing-cashfree-badge">
            Powered by
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#6933D3" />
              <path d="M7.5 14.5L11.5 7.5H16.5L12.5 14.5H7.5Z" fill="#00D09C" />
              <path d="M10.5 16.5L13 12H16.5L14 16.5H10.5Z" fill="#FFFFFF" />
            </svg>
            <strong>Cashfree</strong>
          </span>
        </div>
      </header>

      {paymentMessage && <p className="pricing-plan-state" role="status">{paymentMessage}</p>}
      {paymentError && <p className="pricing-plan-state" role="alert">{paymentError}</p>}

      {loading && <p className="pricing-plan-state" role="status">Loading plans…</p>}
      {error && <div className="pricing-plan-state" role="alert">Couldn’t load plans: {error} <button onClick={() => setAttempt((value) => value + 1)}>Try again</button></div>}
      {!loading && !error && plans.length === 0 && <p className="pricing-plan-state">No plans are available right now.</p>}
      <div className="pricing-plans" aria-label="Plans and pricing">
        {plans.filter((plan) => plan.tier !== "FREE").map((plan) => (
          <article className={`pricing-card${plan.isFeatured ? " pricing-card-featured" : ""}`} key={plan.tier}>
            <div className="pricing-card-top">
              <div className="pricing-plan-name">{plan.name}{plan.isFeatured && <span className="pricing-badge">A GOOD FIT</span>}</div>
              <p>{plan.description}</p>
            </div>
            <div className="pricing-amount"><span>₹</span>{plan.priceInr.toLocaleString("en-IN")}</div>
            <div className="pricing-allowance"><strong>{plan.creditsAllowance.toLocaleString("en-IN")} credits</strong><span>{plan.periodLabel}</span></div>
            {(() => {
              const isCurrent = currentPlan === plan.tier;
              const isLower = Boolean(currentPlan && PLAN_RANK[plan.tier] < PLAN_RANK[currentPlan]);
              const locked = isCurrent || isLower;
              return (
                <button
                  className={`pricing-plan-button${plan.isFeatured ? " pricing-plan-button-featured" : ""}`}
                  disabled={payingTier !== null || locked}
                  onClick={() => choosePlan(plan)}
                >
                  {payingTier === plan.tier
                    ? "Opening checkout…"
                    : isCurrent
                      ? "Current plan"
                      : isLower
                        ? "Included in your plan"
                        : token
                          ? `Upgrade to ${plan.name}`
                          : `Get ${plan.name}`}
                  {!locked && <ArrowRight size={15} />}
                </button>
              );
            })()}
            <div className="pricing-card-divider" />
            <div className="pricing-includes">WHAT’S INCLUDED</div>
            <ul>
              {(Array.isArray(plan.features) ? plan.features : []).map((feature) => <li key={feature}><Check size={15} /><span>{feature}</span></li>)}
            </ul>
            <p className="pricing-card-note">{plan.exampleNote}</p>
          </article>
        ))}
      </div>
      {(() => {
        const freePlan = plans.find((plan) => plan.tier === "FREE");
        if (!freePlan) return null;
        return (
          <article className="pricing-free-banner">
            <div>
              <span className="pricing-section-label">STARTER TIER</span>
              <h3>{freePlan.name} — ₹0 <span>({freePlan.creditsAllowance.toLocaleString("en-IN")} credits, {freePlan.periodLabel})</span></h3>
              <p>{freePlan.description} {freePlan.exampleNote}</p>
            </div>
            <button className="pricing-plan-button pricing-plan-button-free" onClick={() => void goHome()}>
              Explore your workspace <ArrowRight size={15} />
            </button>
          </article>
        );
      })()}

      <dialog className="billing-dialog" ref={billingDialog} aria-labelledby="billing-title" onClose={() => setSelectedPlan(null)} onCancel={(event) => { if (payingTier) event.preventDefault(); }}>
        <form onSubmit={(event) => void startCheckout(event)}>
          <div className="billing-heading">
            <div><span className="pricing-section-label">BEFORE CHECKOUT</span><h2 id="billing-title">Billing details</h2></div>
            <button type="button" className="billing-close" aria-label="Close billing details" disabled={payingTier !== null} onClick={() => billingDialog.current?.close()}>×</button>
          </div>
          <p>Enter your details for the {selectedPlan?.name} plan. Your name and phone number will be shared with Cashfree for checkout.</p>
          <label>Full name<input autoComplete="name" required minLength={2} maxLength={100} value={customerName} onChange={(event) => setCustomerName(event.target.value)} /></label>
          <label>Indian mobile number<input type="tel" autoComplete="tel-national" inputMode="numeric" pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" required maxLength={10} placeholder="10-digit mobile number" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} /></label>
          <label>Billing address<textarea autoComplete="street-address" required minLength={10} maxLength={500} rows={3} placeholder="Street, city, state and PIN code" value={billingAddress} onChange={(event) => setBillingAddress(event.target.value)} /></label>
          {paymentError && <p className="billing-error" role="alert">{paymentError}</p>}
          <button className="billing-submit" type="submit" disabled={payingTier !== null}>{payingTier ? "Opening checkout…" : `Continue to pay ₹${selectedPlan?.priceInr.toLocaleString("en-IN") ?? ""}`}</button>
        </form>
      </dialog>

      {embedded ? (
        <a className="pricing-details-link" href="/pricing">
          Compare features and credits <ArrowRight size={16} />
        </a>
      ) : (
      <section className="pricing-credits" id="credits">
        <div className="pricing-credits-heading">
          <div><span className="pricing-section-label">THE LITTLE DETAILS</span><h2>How credits work<span>.</span></h2><p>Use your credits for the things that help you learn.</p></div>
          <div className="pricing-credits-icon"><Sparkles size={20} /></div>
        </div>
        <div className="pricing-credit-list">
          <div className="pricing-credit-row"><span className="pricing-credit-icon"><BookOpen size={17} /></span><div><strong>Create a tutorial</strong><p>Includes your project tour and up to 7 step guides.</p></div><b>100 <small>credits</small></b></div>
          <div className="pricing-credit-row"><span className="pricing-credit-icon"><MessageCircle size={17} /></span><div><strong>Ask your mentor</strong><p>Get help with your code, one question at a time.</p></div><b>10 <small>credits</small></b></div>
          <div className="pricing-credit-row"><span className="pricing-credit-icon"><Code2 size={17} /></span><div><strong>Keep practicing</strong><p>Edit code and revisit saved tutorials whenever you like.</p></div><b>0 <small>credits</small></b></div>
        </div>
        <div className="pricing-credit-foot"><CircleHelp size={15} /> One-time payments are processed by Cashfree in INR. Plans do not renew automatically.</div>
      </section>
      )}
      <footer className="pricing-footer"><span>MADE FOR LEARNING BY DOING</span><span>LEARN AT YOUR OWN PACE <span>✳</span></span></footer>
    </div>
  );
}
