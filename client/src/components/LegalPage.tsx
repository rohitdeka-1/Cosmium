import PublicFooter from "./PublicFooter";
import PublicHeader from "./PublicHeader";

export type LegalDoc = "privacy" | "terms" | "refunds" | "contact" | "cookies";

interface LegalPageProps {
  doc: LegalDoc;
}

const LAST_UPDATED = "December 7, 2026";

export default function LegalPage({ doc }: LegalPageProps) {
  return (
    <div className="landing-page" id="top">
      <PublicHeader />
      <main className="legal-main">
        <div className="landing-container legal-container">
          <nav className="legal-tabs" aria-label="Legal and support pages">
            <a href="/privacy" className={`legal-tab${doc === "privacy" ? " active" : ""}`}>
              Privacy Policy
            </a>
            <a href="/terms" className={`legal-tab${doc === "terms" ? " active" : ""}`}>
              Terms &amp; Conditions
            </a>
            <a href="/refunds" className={`legal-tab${doc === "refunds" ? " active" : ""}`}>
              Refunds &amp; Cancellations
            </a>
            <a href="/contact" className={`legal-tab${doc === "contact" ? " active" : ""}`}>
              Contact Us
            </a>
            <a href="/cookies" className={`legal-tab${doc === "cookies" ? " active" : ""}`}>
              Cookie Policy
            </a>
          </nav>

          {doc === "privacy" && (
            <article className="legal-article">
              <p className="legal-eyebrow">LEGAL · PRIVACY</p>
              <h1>Privacy Policy</h1>
              <p className="legal-updated">Last updated: {LAST_UPDATED}</p>

              <section>
                <h2>1. Information We Collect</h2>
                <p>
                  When you create a Cosmium account and use the interactive
                  learning workspace, we collect:
                </p>
                <ul>
                  <li>
                    <strong>Account details:</strong> Your name, email address,
                    and a securely hashed password.
                  </li>
                  <li>
                    <strong>Learning workspace data:</strong> Topics you
                    request, clarifying answers, generated Step Cards, code
                    files you write, and messages sent in the &ldquo;I am
                    stuck&rdquo; drawer.
                  </li>
                  <li>
                    <strong>Execution &amp; credit logs:</strong> Standard
                    output/error logs from sandboxed runs and credit transaction
                    records for your subscription allowance.
                  </li>
                </ul>
              </section>

              <section>
                <h2>2. How We Use Your Data</h2>
                <ul>
                  <li>Authenticate your account and keep your session secure.</li>
                  <li>
                    Generate tailored coding workspaces, concept articles, and
                    context-aware debugging hints when you ask for help.
                  </li>
                  <li>
                    Save your project files and track credit usage across
                    sessions.
                  </li>
                </ul>
              </section>

              <section>
                <h2>3. AI Processing &amp; Code Execution</h2>
                <p>
                  When you generate a tutorial or click &ldquo;I am stuck,&rdquo;
                  relevant project context (your current Step Card, workspace
                  files, and recent terminal output) is processed by our
                  configured AI provider solely to generate educational
                  guidance. Code executed via the terminal is run in an isolated
                  sandbox. Please do not paste personal secrets, production
                  credentials, or sensitive data into practice files.
                </p>
              </section>

              <section>
                <h2>4. Security &amp; Data Deletion</h2>
                <p>
                  Passwords are hashed before storage, and long-lived refresh
                  tokens are stored in <code>HttpOnly</code>,{" "}
                  <code>SameSite=Lax</code> cookies rather than browser
                  JavaScript storage. Signing out immediately revokes your
                  server session. Deleting a project permanently deletes its
                  workspace files and chat history from our database.
                </p>
              </section>
            </article>
          )}

          {doc === "terms" && (
            <article className="legal-article">
              <p className="legal-eyebrow">LEGAL · TERMS</p>
              <h1>Terms &amp; Conditions</h1>
              <p className="legal-updated">Last updated: {LAST_UPDATED}</p>

              <section>
                <h2>1. Overview &amp; Acceptance</h2>
                <p>
                  Cosmium (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or
                  &ldquo;us&rdquo;) provides an AI-guided interactive coding
                  education platform featuring personalized workspaces, concept
                  guides, and sandboxed code execution. By creating an account
                  or purchasing a subscription plan on{" "}
                  <strong>cosmium.site</strong>, you agree to be bound by these
                  Terms &amp; Conditions.
                </p>
              </section>

              <section>
                <h2>2. Eligibility &amp; Accounts</h2>
                <p>
                  You must provide accurate registration information and keep
                  your login credentials confidential. You are responsible for
                  all activity occurring under your account. Accounts are
                  intended for individual learners and may not be shared or
                  resold.
                </p>
              </section>

              <section>
                <h2>3. Plans, Credits &amp; Billing</h2>
                <ul>
                  <li>
                    <strong>Free Tier:</strong> New accounts receive a one-time
                    starter credit allowance to explore guided tutorials and
                    mentor assistance.
                  </li>
                  <li>
                    <strong>Paid Plans (Learner, Scholar, Master):</strong>{" "}
                    Each purchase is a one-time payment in Indian Rupees (INR).
                    The paid plan lasts 30 days and does not renew automatically.
                    Unused credits remain available after the plan ends.
                  </li>
                  <li>
                    <strong>Credit Usage:</strong> Creating a tutorial costs 100
                    credits and asking the mentor costs 10 credits. Credits are
                    reserved when a request starts and refunded if it fails.
                    Editing files and running code in the sandbox consume zero credits.
                  </li>
                </ul>
              </section>

              <section>
                <h2>4. Acceptable Use of Sandbox &amp; AI</h2>
                <p>
                  You agree to use Cosmium strictly for lawful educational
                  purposes. You must not attempt to bypass sandbox resource
                  limits, run denial-of-service scripts, mine cryptocurrency,
                  access unauthorized networks, or automate bulk scraping of
                  our AI endpoints. We reserve the right to rate-limit or
                  suspend accounts that abuse platform resources.
                </p>
              </section>

              <section>
                <h2>5. Intellectual Property &amp; Your Code</h2>
                <p>
                  You retain full ownership of the code you write inside your
                  Cosmium workspace. You grant Cosmium a limited license to
                  store, execute in the sandbox, and process your workspace
                  context with our AI models solely to deliver the learning
                  experience. All Cosmium branding, UI, and platform software
                  remain our exclusive intellectual property.
                </p>
              </section>

              <section>
                <h2>6. Educational Disclaimer &amp; Liability</h2>
                <p>
                  AI-generated explanations, starter templates, and debugging
                  hints are provided for educational purposes &ldquo;as
                  is.&rdquo; While we strive for accuracy, you should review and
                  test all code before using it in production systems. To the
                  maximum extent permitted by law, Cosmium&rsquo;s total
                  liability for any claim is limited to the subscription fees
                  paid by you in the preceding 30 days.
                </p>
              </section>

              <section>
                <h2>7. Governing Law</h2>
                <p>
                  These Terms &amp; Conditions are governed by and construed in
                  accordance with the laws of India. Any disputes shall be
                  subject to the exclusive jurisdiction of the courts in India.
                </p>
              </section>
            </article>
          )}

          {doc === "refunds" && (
            <article className="legal-article">
              <p className="legal-eyebrow">LEGAL · REFUNDS &amp; CANCELLATIONS</p>
              <h1>Refunds &amp; Cancellations Policy</h1>
              <p className="legal-updated">Last updated: {LAST_UPDATED}</p>

              <section>
                <h2>1. Subscription Cancellations</h2>
                <p>
                  Paid plans do not renew automatically. To request cancellation of an
                  active plan, email{" "}
                  <a href="mailto:cosmiumofficial@gmail.com">cosmiumofficial@gmail.com</a>.
                  Upon
                  cancellation, you will retain access to your saved workspaces
                  and any remaining credits.
                </p>
              </section>

              <section>
                <h2>2. Eligibility for Refunds</h2>
                <p>
                  Because Cosmium provisions real-time AI compute tokens upon
                  usage, refunds are handled fairly under the following rules:
                </p>
                <ul>
                  <li>
                    <strong>Unused Subscription (7-Day Window):</strong> If you
                    purchased or renewed a paid plan by mistake and have
                    consumed <strong>zero (0) credits</strong> during that
                    billing cycle, you are eligible for a 100% full refund
                    within 7 days of the transaction.
                  </li>
                  <li>
                    <strong>Duplicate or Erroneous Charges:</strong> Any
                    verified duplicate payment or technical billing error will be
                    refunded in full.
                  </li>
                  <li>
                    <strong>Partially Used Plans:</strong> Once AI credits from
                    a billing cycle have been used to generate tutorials or
                    mentor responses, that cycle is non-refundable, though you
                    no automatic renewal is scheduled.
                  </li>
                </ul>
              </section>

              <section>
                <h2>3. Failed AI Requests &amp; Credit Protection</h2>
                <p>
                  Credits are reserved when an AI tutorial setup or mentor request
                  starts. If the request fails, the reserved credits are refunded.
                </p>
              </section>

              <section>
                <h2>4. How to Request a Refund &amp; Processing Time</h2>
                <p>
                  To request a cancellation or refund, email{" "}
                  <a href="mailto:cosmiumofficial@gmail.com">cosmiumofficial@gmail.com</a>{" "}
                  from your registered account email with your transaction ID
                  and reason. Approved refunds are initiated within 48 hours and
                  credited back to your original payment method within{" "}
                  <strong>5–7 business days</strong> (depending on your bank or
                  payment provider).
                </p>
              </section>
            </article>
          )}

          {doc === "contact" && (
            <article className="legal-article">
              <p className="legal-eyebrow">SUPPORT · CONTACT US</p>
              <h1>Contact Us</h1>
              <p className="legal-updated">
                Have a question about your workspace, credits, or billing? We’re
                here to help.
              </p>

              <div className="legal-contact-grid">
                <div className="legal-contact-card">
                  <span>GENERAL &amp; TECHNICAL SUPPORT</span>
                  <strong>
                    <a href="mailto:cosmiumofficial@gmail.com">cosmiumofficial@gmail.com</a>
                  </strong>
                  <p>
                    Workspace issues, account access, bug reports, and learning
                    feedback.
                  </p>
                </div>
                <div className="legal-contact-card">
                  <span>PHONE &amp; WHATSAPP</span>
                  <strong>
                    <a href="tel:+919073482702">+91 90734 82702</a>
                  </strong>
                  <p>
                    Account, subscription, cancellation, and refund support.
                  </p>
                </div>
              </div>

              <section>
                <h2>Merchant &amp; Legal Identity</h2>
                <p>
                  <strong>Legal name:</strong> Rohit Deka
                </p>
                <p>
                  <strong>Email:</strong>{" "}
                  <a href="mailto:cosmiumofficial@gmail.com">cosmiumofficial@gmail.com</a>
                </p>
                <p>
                  <strong>Phone:</strong>{" "}
                  <a href="tel:+919073482702">+91 90734 82702</a>
                </p>
              </section>

              <section>
                <h2>Support Hours &amp; Response Time</h2>
                <ul>
                  <li>
                    <strong>Operating Hours:</strong> Monday to Friday, 10:00 AM
                    – 6:00 PM IST
                  </li>
                  <li>
                    <strong>Typical Response Time:</strong> Within 24–48
                    business hours
                  </li>
                  <li>
                    <strong>Platform Website:</strong>{" "}
                    <a href="https://www.cosmium.site">https://www.cosmium.site</a>
                  </li>
                </ul>
              </section>

              <section>
                <h2>When Reaching Out About Billing</h2>
                <p>
                  Please send your message from the email address registered on
                  your Cosmium account and include your payment reference or
                  date of transaction so our team can resolve your request
                  quickly.
                </p>
              </section>
            </article>
          )}

          {doc === "cookies" && (
            <article className="legal-article">
              <p className="legal-eyebrow">LEGAL · COOKIES</p>
              <h1>Cookie Policy</h1>
              <p className="legal-updated">Last updated: {LAST_UPDATED}</p>

              <section>
                <h2>1. How Cosmium Uses Cookies</h2>
                <p>
                  Cosmium uses only strictly necessary cookies required to keep
                  you signed in securely. We do not use third-party advertising
                  or cross-site tracking cookies.
                </p>
              </section>

              <section>
                <h2>2. Cookies We Set</h2>
                <ul>
                  <li>
                    <strong>
                      <code>refreshToken</code> (Strictly Necessary):
                    </strong>{" "}
                    An <code>HttpOnly</code>, <code>SameSite=Lax</code> cookie
                    scoped to authentication endpoints (valid for up to 28
                    days). It allows your session to renew seamlessly without
                    exposing your refresh credential to page scripts. Signing
                    out revokes and clears this cookie.
                  </li>
                </ul>
              </section>

              <section>
                <h2>3. Local Browser Storage</h2>
                <p>
                  We use <code>localStorage</code> for your short-lived access
                  session state and workspace UI preferences (such as panel
                  widths and walkthrough state). Clearing your browser storage
                  or signing out removes this data.
                </p>
              </section>
            </article>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
