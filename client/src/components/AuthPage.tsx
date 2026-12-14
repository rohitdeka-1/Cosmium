import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Spinner } from "./Shared";
import AuthFilm from "./AuthFilm";
import "../styles/orbit-auth.css";
import { api } from "../api";
import { getError } from "./Shared";
type Props = {
  success: boolean;
  authMode: "login" | "register";
  setAuthMode: Dispatch<SetStateAction<"login" | "register">>;
  setError: Dispatch<SetStateAction<string>>;
  error: string;
  loading: boolean;
  auth: (e: FormEvent<HTMLFormElement>) => void;
  pendingVerificationEmail: string | null;
  cancelVerification: () => void;
  resendVerification: () => Promise<boolean>;
};

function fieldMessage(input: HTMLInputElement, register: boolean) {
  if (input.name === "name" && input.value.trim().length < 2) return "Enter at least two characters for your name.";
  if (register && input.name === "password" && new TextEncoder().encode(input.value).length > 72)
    return "Use at most 72 UTF-8 bytes for your password.";
  return input.validationMessage;
}

export default function AuthPage({
  success,
  authMode,
  setAuthMode,
  setError,
  error,
  loading,
  auth,
  pendingVerificationEmail,
  cancelVerification,
  resendVerification,
}: Props) {
  const [resentNote, setResentNote] = useState("");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");

  async function requestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResetError("");
    setResetLoading(true);
    try {
      await api("/auth/forgot-password", undefined, "POST", { email: resetEmail });
      setResetSent(true);
    } catch (err) {
      setResetError(getError(err));
    } finally {
      setResetLoading(false);
    }
  }
  const register = authMode === "register";
  const fields = register ? ["name", "email", "password"] : ["email", "password"];
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const flare = useRef<Animation | null>(null);
  const [focusPhase, setFocusPhase] = useState<"empty" | "typing" | "idle">("empty");
  const [valid, setValid] = useState(false);
  const idleTimer = useRef(0);
  const emailBeforeEdit = useRef("");
  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  const [localError, setLocalError] = useState("");
  const screen = useRef<HTMLElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const current = fields[index];
  const passwordStep = current === "password";
  const auxiliary = Boolean(pendingVerificationEmail || forgotOpen);

  useEffect(() => {
    if (auxiliary) return;
    const field = form.current?.elements.namedItem(current) as HTMLInputElement | null;
    field?.focus({ preventScroll: true });
    window.clearTimeout(idleTimer.current);
    setFocusPhase(field?.value ? "idle" : "empty");
    setValid(Boolean(field?.value && !fieldMessage(field, register)));

  }, [current, authMode, auxiliary, register]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () => {
      screen.current?.style.setProperty("--auth-height", viewport.height + "px");
      if (viewport.height < window.innerHeight - 100 && document.activeElement instanceof HTMLInputElement)
        document.activeElement.scrollIntoView({ block: "nearest" });
    };
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);
  function positionLight(field: HTMLInputElement, insertionEnd?: number) {
    const wrapper = field.parentElement!;
    const measure = wrapper.querySelector<HTMLElement>(".orbit-measure")!;
    const offset = field.selectionDirection === "backward" ? field.selectionStart : field.selectionEnd;
    // Email inputs omit selection offsets. Use the trailing edge of their text.
    const length = offset ?? insertionEnd ?? field.value.length;
    measure.textContent = field.type === "password" ? "•".repeat(length) : field.value.slice(0, length);
    wrapper.style.setProperty("--light-x", (measure.offsetWidth - field.scrollLeft) + "px");
    wrapper.style.setProperty("--light-opacity", field.value ? ".35" : ".85");
  }
  function pulse(field: HTMLInputElement) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    flare.current?.cancel();
    flare.current = field.parentElement!.querySelector("i")!.animate(
      [{ opacity: .95, transform: "scaleX(1.65)" }, { opacity: .35, transform: "scaleX(1)" }],
      { duration: 240, easing: "ease-out" },
    );
  }
  function edit(field: HTMLInputElement, event: InputEvent) {
    window.clearTimeout(idleTimer.current);
    setValid(!fieldMessage(field, register));
    setFocusPhase(field.value ? "typing" : "empty");
    if (field.value) idleTimer.current = window.setTimeout(() => setFocusPhase("idle"), 2000);
    let end = field.selectionEnd ?? field.value.length;
    if (field.type === "email" && event.inputType === "insertText" && event.data) {
      const before = emailBeforeEdit.current;
      let suffix = 0;
      while (suffix < before.length && suffix < field.value.length - event.data.length &&
        before[before.length - suffix - 1] === field.value[field.value.length - suffix - 1]) suffix++;
      end = field.value.length - suffix;
    }
    positionLight(field, end);
    pulse(field);
    if (event.isComposing || event.inputType !== "insertText" || !field.value ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const entry = field.parentElement!;
    const glyph = document.createElement("span");
    glyph.className = "orbit-glyph";
    glyph.setAttribute("aria-hidden", "true");
    glyph.textContent = field.type === "password" ? "•" : event.data;
    if (!glyph.textContent) return;
    glyph.style.left = entry.style.getPropertyValue("--light-x");
    entry.append(glyph);
    glyph.animate([{opacity:.95,transform:"translate(-100%,6px)"}, {opacity:0,transform:"translate(-100%,0)"}],
      {duration:180,easing:"ease-out"}).finished.then(() => glyph.remove(), () => glyph.remove());
  }
  function press() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const button = form.current?.querySelector<HTMLElement>(".orbit-next");
    if (!button) return;
    button.animate([{scale:"1"},{scale:".94"},{scale:"1"}],{duration:180});
    const ring = form.current!.querySelector<HTMLElement>(".orbit-ring")!;
    ring.style.left = button.offsetLeft + "px";
    ring.style.width = button.offsetWidth + "px";
    ring.animate([{opacity:.75,transform:"scale(.96)"},{opacity:0,transform:"scale(1.4)"}],{duration:350});
  }
  function shake() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    form.current?.querySelector(".orbit-question:not([hidden]):not(.leaving)")?.animate(
      [{translate:"0"}, {translate:"-5px"}, {translate:"4px"}, {translate:"-2px"}, {translate:"0"}],
      { duration: 280, easing:"ease-out" });
  }
  useEffect(() => { if (error) shake(); }, [error]);
  function move(next: number) {
    if (next !== index) setLeaving(index);
    setLocalError("");
    setError("");
    setIndex(next);
  }
  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const element = event.currentTarget;
    // Keep the whole native credential form mounted for autofill and FormData.
    for (let n = 0; n <= index; n++) {
      const input = element.elements.namedItem(fields[n]) as HTMLInputElement;
      const message = fieldMessage(input, register);
      if (message) {
        shake();
        setIndex(n);
        setLocalError(message);
        input.focus();
        return;
      }
    }
    if (!passwordStep) { move(index + 1); return; }
    const terms = element.elements.namedItem("termsAccepted") as HTMLInputElement | null;
    if (terms && !terms.checked) {
      setLocalError("Accept the Terms & Conditions and Privacy Policy to continue.");
      shake();
      terms.focus();
      return;
    }
    setLocalError("");
    auth(event);
  }
  function switchMode() {
    const next = register ? "login" : "register";
    form.current?.reset();
    cancelVerification();
    setForgotOpen(false);
    setResetSent(false);
    setResetError("");
    setResentNote("");
    flare.current?.cancel();
    setFocusPhase("empty");
    move(0);
    setLeaving(null);
    setAuthMode(next);
    const url = new URL(location.href);
    url.searchParams.set("mode", next);
    history.replaceState(null, "", url);
  }
  const words = (line: string, start: number) => line.split(" ").map((word, i) =>
    <span className="orbit-word" key={word} style={{ animationDelay: (360 + (i + start) * 90) + "ms" }}>{word}{" "}</span>);
  return (
    <main className={`orbit-auth${success ? " auth-complete" : ""}`} ref={screen} data-focus={auxiliary || success ? "empty" : focusPhase} data-invalid={Boolean(localError || error)}>
      <AuthFilm step={pendingVerificationEmail || success ? fields.length : index}/>
      {success && <div className="orbit-confirmed" role="status"><Check size={36}/> Signed in</div>}
      <header className="orbit-nav" inert={success}>
        <a className="orbit-brand" href="/"><span aria-hidden="true">✳</span> Cosmium</a>
        <button type="button" disabled={loading} onClick={switchMode}>{register ? "Log in" : "Sign up"} <ArrowRight size={15}/></button>
      </header>
      <section className="orbit-stage" inert={success}>
        <h1 className="orbit-heading">
          {pendingVerificationEmail ? "Check your email" : forgotOpen ? "Reset your password"
            : <>{words(register ? "Give your ideas" : "Welcome back to", 0)}<em>{words(register ? "an orbit." : "your orbit.", 3)}</em></>}
        </h1>
        {pendingVerificationEmail && <p>We sent a verification link to {pendingVerificationEmail}.</p>}
        {pendingVerificationEmail ? (
          <div className="auth-form">
            <p className="settings-hint" style={{ marginTop: 0 }}>
              Click the verification link in your inbox (valid for 15 minutes) to activate your account and open your workspace.
            </p>
            {resentNote && <p className="settings-feedback" role="status">{resentNote}</p>}
            {error && (
              <div className="error-box" role="alert">
                {error}
              </div>
            )}
            <button
              type="button"
              className="primary auth-submit"
              disabled={loading}
              onClick={() => {
                setResentNote("");
                void resendVerification().then(sent => { if (sent) setResentNote("A fresh verification link was sent to your inbox."); });
              }}
            >
              {loading ? <Spinner /> : "Resend verification link"}{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <p className="auth-switch text-center">
              Wrong email?{" "}
              <button
                type="button"
                onClick={() => {
                  setResentNote("");
                  setError("");
                  cancelVerification();
                }}
              >
                Change email
              </button>
            </p>
          </div>
        ) : forgotOpen ? (
          <div className="auth-form">
            {resetSent ? (
              <p role="status">If an account exists for this email, a reset link will be sent. Please check your inbox.</p>
            ) : (
              <form className="auth-form reset-request-form" onSubmit={(event) => void requestReset(event)}>
                <label>Email address<input type="email" name="email" id="auth-reset-email" inputMode="email" autoComplete="email" required value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} placeholder="you@example.com" /></label>
                {resetError && <div className="error-box" role="alert">{resetError}</div>}
                <button className="primary auth-submit" disabled={resetLoading}>{resetLoading ? <Spinner /> : "Send reset link"}</button>
              </form>
            )}
            <p className="auth-switch text-center"><button type="button" onClick={() => { setForgotOpen(false); setResetSent(false); setResetError(""); }}>Back to sign in</button></p>
          </div>
        ) : null}
          <form hidden={auxiliary} ref={form} key={authMode} className="orbit-form" onSubmit={advance} onKeyDown={e => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing && e.target instanceof HTMLInputElement) press();
            }} noValidate
            onInput={() => { setError(""); setLocalError(""); }}>
            {fields.map((field, n) => {
              const active = index === n;
              const label = field === "name" ? "Your name" : field === "email" ? "Your email" : "Your password";
              const Icon = field === "name" ? UserRound : field === "email" ? Mail : LockKeyhole;
              return <div key={field} hidden={!active && leaving !== n} inert={!active} aria-hidden={!active}
                className={`orbit-question${!active && leaving === n ? " leaving" : ""}`}
                onAnimationEnd={e => { if (e.animationName === "orbit-question-out") setLeaving(null); }}>
                {field === "password" ? <span className="orbit-mask-icon" aria-label="Password masked" role="img"><Eye size={22}/><EyeOff size={22}/></span> : <Icon size={22} aria-hidden="true"/>}
                <span className="orbit-entry">
                <input onFocus={e => positionLight(e.currentTarget)} onSelect={e => positionLight(e.currentTarget)}
                  onBeforeInput={e => { if (field === "email") emailBeforeEdit.current = e.currentTarget.value; }} onInput={e => edit(e.currentTarget, e.nativeEvent as InputEvent)} onScroll={e => positionLight(e.currentTarget)} id={`auth-${authMode}-${field}`} name={field} inputMode={field === "email" ? "email" : "text"} aria-label={label} aria-invalid={active && Boolean(localError || error)} aria-describedby={active ? "orbit-feedback" : undefined}
                  type={field === "password" ? "password" : field === "email" ? "email" : "text"}
                  autoComplete={field === "password" ? (register ? "new-password" : "current-password") : field === "email" && !register ? "username" : field}
                  autoCapitalize={field === "name" ? "words" : "none"} spellCheck={false}
                  required minLength={field === "name" ? 2 : field === "password" && register ? 8 : undefined}
                  maxLength={field === "name" ? 50 : undefined} placeholder={label}
                  />
                <span className="orbit-measure" aria-hidden="true"/><i aria-hidden="true"/>
                {field === "email" && active && valid && <Check className="orbit-email-check" size={16} aria-label="Valid email"/>}
                </span>
              </div>;
            })}
            {register && passwordStep && <>
              <p className="orbit-rule">At least 8 characters, up to 72 UTF-8 bytes.</p>
              <label className="orbit-terms"><input type="checkbox" autoComplete="off" name="termsAccepted" required/>
                <span>I accept the <a href="/terms" target="_blank" rel="noreferrer">Terms &amp; Conditions</a> and <a href="/privacy" target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
              </label>
            </>}
            <div id="orbit-feedback" role="alert">{localError || error}</div>
            <div className="orbit-actions">
              {index > 0 && <button type="button" disabled={loading} onClick={() => move(index - 1)}><ArrowLeft size={14}/> Back</button>}
              <button type="submit" className={`orbit-next${valid ? " ready" : ""}`} disabled={loading}>
                {loading ? <Spinner/> : <>{!passwordStep ? "Next" : register ? "Sign up" : "Log in"} <ArrowRight size={15}/></>}
              </button>
              <i className="orbit-ring" aria-hidden="true"/>
            </div>
            <div className="orbit-dots" role="img" aria-label={`Step ${index + 1} of ${fields.length}`}>
              {fields.map((name, n) => <i key={name} className={n === index ? "current" : ""}/>)}
            </div>
            {!register && passwordStep && <button type="button" className="orbit-forgot" onClick={() => { setError(""); setForgotOpen(true); }}>Forgot password?</button>}
          </form>
      </section>

    </main>
  );
}
