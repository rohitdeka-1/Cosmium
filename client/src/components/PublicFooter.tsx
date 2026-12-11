import { ArrowUpRight } from "lucide-react";
import { Logo } from "./Shared";

import { CosmiumWordmark } from "./CosmiumBrand";

export default function PublicFooter({ journey = false }: { journey?: boolean }) {
  return (
    <footer className="public-footer">
      <div className="landing-container">
        <div className="public-footer-main">
          <div className="public-footer-brand">
            {journey ? <CosmiumWordmark/> : <a href="/" className="public-logo" aria-label="Cosmium home"><Logo /></a>}
            <p>A space to learn coding with AI guidance, hands-on practice, and a path shaped around your goals.</p>
            <span>✳ &nbsp; MADE FOR CURIOUS MINDS</span>
          </div>
          <nav className="public-footer-nav" aria-label="Footer navigation">
            <div><h2>EXPLORE</h2><a href="/#workspace">The workspace</a><a href="/#how-it-works">How it works</a><a href="/pricing">Pricing</a></div>
            <div><h2>YOUR SPACE</h2><a href="/workspace">Start learning <ArrowUpRight size={13} /></a><a href="/workspace?mode=login">Sign in</a></div>
            <div><h2>LEGAL &amp; SUPPORT</h2><a href="/privacy">Privacy Policy</a><a href="/terms">Terms &amp; Conditions</a><a href="/refunds">Refunds &amp; Cancellations</a><a href="/contact">Contact Us</a><a href="/cookies">Cookie Policy</a></div>
          </nav>
        </div>
        <div className="public-footer-bottom"><span>© {new Date().getFullYear()} Cosmium</span><span>YOUR CURIOSITY. YOUR PACE. YOUR LEARNING SPACE.</span><a href="#top">Back to top ↑</a></div>
      </div>
    </footer>
  );
}
