import { ArrowUpRight } from "lucide-react";
import { Logo } from "./Shared";

export default function PublicHeader() {
  return (
    <header className="public-header">
      <div className="public-header-inner">
        <a className="public-logo" href="/" aria-label="Cosmium home"><Logo /></a>
        <nav className="public-nav" aria-label="Main navigation">
          <a href="/pricing">Pricing</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms &amp; Conditions</a>
          <a href="/contact">Contact us</a>
        </nav>
        <div className="public-actions">
          <a className="public-signin" href="/workspace?mode=login">Sign in</a>
          <a className="public-start" href="/workspace">Get started <ArrowUpRight size={15} /></a>
        </div>
      </div>
    </header>
  );
}
