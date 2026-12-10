import type { ReactNode } from "react";
import { CoverStrip } from "./CosmiumBrand";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="cos-home cos-auth">
      <main className="account-panel">
        <header>
          <a className="cos-brand" href="/" aria-label="Cosmium home"><span>✳</span> Cosmium</a>
          <a href="/pricing">Pricing</a>
        </header>
        <div className="account-fields">{children}</div>
        <footer>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms &amp; Conditions</a>
        </footer>
      </main>
      <aside className="account-art" aria-hidden="true">
        <p>Make progress<br /><em>one line at a time.</em></p>
        <CoverStrip />
        <img src="/cosmium-bust.webp" alt="" />
      </aside>
    </div>
  );
}
