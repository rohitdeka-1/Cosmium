import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import LandingPage from "./components/LandingPage";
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
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {window.location.pathname === "/" ? <LandingPage /> : window.location.pathname === "/pricing" ? <PublicPricingPage /> : <App />}
  </React.StrictMode>,
);
