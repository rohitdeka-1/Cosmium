import React, { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";

import "./styles/base.css";
import "./styles/auth.css";
import "./styles/app.css";
import "./styles/creation.css";
import "./styles/workspace.css";
import "./styles/responsive.css";
import "./styles/editor.css";
import "./styles/guidance.css";
import "./styles/walkthrough.css";
import "./styles/pricing.css";
import "./styles/profile.css";
import "./styles/landing.css";
import "./styles/cosmium-home.css";
import "./styles/public-pricing.css";
import "./styles/legal.css";
import "./styles/admin.css";
import "./styles/account.css";
import "./styles/dashboard.css";

const AdminPortal = lazy(() => import("./components/AdminPortal"));
const App = lazy(() => import("./App"));
const LegalPage = lazy(() => import("./components/LegalPage"));
const PublicPricingPage = lazy(() => import("./components/PublicPricingPage"));
const ResetPasswordPage = lazy(() => import("./components/ResetPasswordPage"));

const DashboardPreview = import.meta.env.DEV ? lazy(() => import("./components/DashboardPreview")) : null;

const pathname = window.location.pathname;

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={<div className="workspace-loading" role="status">Loading…</div>}>
    {pathname === "/dashboard-preview" && DashboardPreview ? (
      <DashboardPreview />
    ) : pathname === "/reset-password" ? (
      <ResetPasswordPage />
    ) : pathname === "/admin" ? (
      <AdminPortal />
    ) : pathname === "/pricing" ? (
      <PublicPricingPage />
    ) : pathname === "/privacy" ? (
      <LegalPage doc="privacy" />
    ) : pathname === "/terms" ? (
      <LegalPage doc="terms" />
    ) : pathname === "/refunds" || pathname === "/refund-policy" ? (
      <LegalPage doc="refunds" />
    ) : pathname === "/contact" || pathname === "/contact-us" ? (
      <LegalPage doc="contact" />
    ) : pathname === "/cookies" ? (
      <LegalPage doc="cookies" />
    ) : (
      <App />
    )}
    </Suspense>
  </React.StrictMode>,
);
