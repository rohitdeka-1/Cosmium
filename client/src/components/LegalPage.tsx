import PublicFooter from "./PublicFooter";
import PublicHeader from "./PublicHeader";

export type LegalDoc = "privacy" | "terms" | "cookies";

interface LegalPageProps {
  doc: LegalDoc;
}

const LAST_UPDATED = "December 6, 2026";

export default function LegalPage({ doc }: LegalPageProps) {
  return (
    <div className="landing-page" id="top">
      <PublicHeader />
      <main className="legal-main">
        <div className="landing-container legal-container">
          <nav className="legal-tabs" aria-label="Legal documents">
            <a
              href="/privacy"
              className={`legal-tab${doc === "privacy" ? " active" : ""}`}
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              className={`legal-tab${doc === "terms" ? " active" : ""}`}
            >
              Terms of Service
            </a>
            <a
              href="/cookies"
              className={`legal-tab${doc === "cookies" ? " active" : ""}`}
            >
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
                  When you create a Cosmium account and use the workspace, we
                  collect:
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
                    <strong>Execution logs:</strong> Standard output and error
                    output produced when you run code in the practice terminal.
                  </li>
                </ul>
              </section>

              <section>
                <h2>2. How We Use Your Data</h2>
                <ul>
                  <li>
                    Authenticate your account and keep your session secure.
                  </li>
                  <li>
                    Generate tailored coding workspaces, Step Cards, and
                    context-aware debugging hints when you ask for help.
                  </li>
                  <li>
                    Save your project files so you can resume learning across
                    sessions.
                  </li>
                </ul>
              </section>

              <section>
                <h2>3. AI Processing &amp; Code Execution</h2>
                <p>
                  When you request workspace generation or click &ldquo;I am
                  stuck,&rdquo; relevant project context (your current Step
                  Card, workspace files, and recent terminal output) is sent to
                  our configured AI provider to generate guidance. When you run
                  code, files are executed in an isolated sandbox environment.
                  Please avoid pasting real passwords, API keys, or sensitive
                  personal data into practice code files.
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
              <h1>Terms of Service</h1>
              <p className="legal-updated">Last updated: {LAST_UPDATED}</p>

              <section>
                <h2>1. Acceptance of Terms</h2>
                <p>
                  By creating an account or using Cosmium, you agree to these
                  Terms of Service. If you do not agree, please do not use the
                  platform.
                </p>
              </section>

              <section>
                <h2>2. Educational Use &amp; Acceptable Conduct</h2>
                <p>
                  Cosmium is an interactive coding education platform. You agree
                  not to misuse the code execution sandbox or AI endpoints,
                  including attempting to bypass sandbox limits, run denial-of-service
                  workloads, mine cryptocurrency, or probe unauthorized systems.
                </p>
              </section>

              <section>
                <h2>3. Your Code &amp; Content</h2>
                <p>
                  You retain ownership of the code you write inside your
                  Cosmium workspaces. You grant Cosmium permission to store,
                  display, execute in the sandbox, and pass your workspace
                  context to our AI service solely to provide the features you
                  request.
                </p>
              </section>

              <section>
                <h2>4. AI Guidance Disclaimer</h2>
                <p>
                  AI-generated explanations, starter templates, and debugging
                  hints are provided for learning purposes &ldquo;as is.&rdquo;
                  Always review and test code before using it in production
                  environments.
                </p>
              </section>

              <section>
                <h2>5. Account Termination</h2>
                <p>
                  You may stop using Cosmium at any time. We reserve the right
                  to suspend accounts that abuse execution resources or violate
                  these terms.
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
