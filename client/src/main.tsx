import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import LandingPage from "./components/LandingPage";
import LegalPage from "./components/LegalPage";
import PublicPricingPage from "./components/PublicPricingPage";
import "./styles/base.css";
import "./styles/auth.css";
import "./styles/app.css";
import "./styles/workspace.css";
import "./styles/responsive.css";
import "./styles/editor.css";
import "./styles/guidance.css";
import "./styles/walkthrough.css";
import "./styles/pricing.css";
import "./styles/profile.css";
import "./styles/landing.css";
import "./styles/legal.css";

const pathname = window.location.pathname;

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {pathname === "/" ? (
      <LandingPage />
    ) : pathname === "/pricing" ? (
      <PublicPricingPage />
    ) : pathname === "/privacy" ? (
      <LegalPage doc="privacy" />
    ) : pathname === "/terms" ? (
      <LegalPage doc="terms" />
    ) : pathname === "/cookies" ? (
      <LegalPage doc="cookies" />
    ) : (
      <App />
    )}
  </React.StrictMode>,
);
