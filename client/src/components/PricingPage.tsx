import { ArrowRight, BookOpen, Check, CircleHelp, Code2, MessageCircle, Sparkles } from "lucide-react";

const plans = [
  { name: "Free", description: "A place to get started.", price: "0", allowance: "1 tutorial", period: "one time", features: ["1 guided tutorial", "10 mentor questions", "Revisit your saved tutorial"], example: "Your first project is on us.", free: true },
  { name: "Starter", description: "For the curious beginner.", price: "149", allowance: "500 credits", period: "per month", features: ["Example: 2 tutorials + 30 questions", "Personalized learning paths", "Revisit your saved tutorials"], example: "A little progress, every week." },
  { name: "Builder", description: "For making learning a habit.", price: "299", allowance: "1,200 credits", period: "per month", features: ["Example: 6 tutorials + 60 questions", "Personalized learning paths", "Revisit your saved tutorials"], example: "More room to experiment.", featured: true },
  { name: "Pro", description: "For your bigger ideas.", price: "599", allowance: "2,600 credits", period: "per month", features: ["Example: 13 tutorials + 130 questions", "Personalized learning paths", "Revisit your saved tutorials"], example: "Keep building, project after project." },
];

type Props = { goHome: () => Promise<void> };

export default function PricingPage({ goHome }: Props) {
  return (
    <div className="pricing-page content-width">
      <header className="pricing-hero">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> SIMPLE, FLEXIBLE PRICING</div>
          <h1>Make room for <span>your next idea.</span></h1>
          <p>Start with a free tutorial. When you’re ready for more, choose the space to keep building.</p>
        </div>
        <div className="pricing-preview"><span className="pricing-preview-dot" /> PRICING PREVIEW <span>Subscriptions coming soon</span></div>
      </header>

      <div className="pricing-plans" aria-label="Plans and pricing">
        {plans.map((plan) => (
          <article className={`pricing-card${plan.featured ? " pricing-card-featured" : ""}`} key={plan.name}>
            <div className="pricing-card-top">
              <div className="pricing-plan-name">{plan.name}{plan.featured && <span className="pricing-badge">A GOOD FIT</span>}</div>
              <p>{plan.description}</p>
            </div>
            <div className="pricing-amount"><span>₹</span>{plan.price}{!plan.free && <small>/ month</small>}</div>
            <div className="pricing-allowance"><strong>{plan.allowance}</strong><span>{plan.period}</span></div>
            {plan.free ? (
              <button className="pricing-plan-button pricing-plan-button-free" onClick={() => void goHome()}>Explore your workspace <ArrowRight size={15} /></button>
            ) : (
              <button className={`pricing-plan-button${plan.featured ? " pricing-plan-button-featured" : ""}`} disabled>Coming soon</button>
            )}
            <div className="pricing-card-divider" />
            <div className="pricing-includes">WHAT’S INCLUDED</div>
            <ul>
              {plan.features.map((feature) => <li key={feature}><Check size={15} /><span>{feature}</span></li>)}
            </ul>
            <p className="pricing-card-note">{plan.example}</p>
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
          <div className="pricing-credit-row"><span className="pricing-credit-icon"><Code2 size={17} /></span><div><strong>Keep building</strong><p>Edit code and revisit saved tutorials whenever you like.</p></div><b>0 <small>credits</small></b></div>
        </div>
        <div className="pricing-credit-foot"><CircleHelp size={15} /> Paid credits reset each month. The free tutorial is a one-time allowance.</div>
      </section>
      <footer className="pricing-footer"><span>MADE FOR LEARNING BY DOING</span><span>BUILD AT YOUR OWN PACE <span>✳</span></span></footer>
    </div>
  );
}
