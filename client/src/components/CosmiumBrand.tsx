import { useRef, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";

export const covers = ["Your first project", "Learn by doing", "A path of your own", "", "Ideas in code", "Small steps big projects", "Ask your AI"];

export function Cover({ index }: { index: number }) {
  return <div className={`poster poster-${index}`}><span>{covers[index]}</span></div>;
}

export function StartLink({ label = "Start learning" }: { label?: string }) {
  return <a className="cos-start" href="/workspace">{label} <ArrowRight size={16} /></a>;
}

export function CosmiumWordmark() {
  return <a href="/" className="cos-brand" aria-label="Cosmium home"><span aria-hidden="true">✳</span> Cosmium</a>;
}

export function CosmiumNav({ pricing = false, journey = false }: { pricing?: boolean; journey?: boolean }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="cos-nav"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <CosmiumWordmark/>
      <button className="cos-menu" ref={toggle} aria-expanded={open} aria-controls="cos-links"
        aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
      <nav id="cos-links" aria-label="Main navigation" onClick={() => setOpen(false)}>
        <a href={journey ? "#workspace" : "/#workspace"}>Workspace</a>
        <a href="/#how-it-works">How it works</a>
        <a href={journey ? "#growth" : pricing ? "/pricing" : "#pricing"} aria-current={pricing ? "page" : undefined}>Pricing</a>
        {journey && <a href="/contact">Contact us</a>}
          <a href="/workspace?mode=login">Sign in</a>
      </nav>
      <StartLink label="Get started" />
    </header>
  );
}

export function CoverStrip() {
  return (
      <div className="cos-strip" aria-hidden="true">
        {[...covers, ...covers].map((_, i) => (
          <div className="cos-slide" key={i} style={{ animationDelay: `-${i * 2.8}s` }}>
            <Cover index={i % covers.length} />
          </div>
        ))}
      </div>
  );
}
