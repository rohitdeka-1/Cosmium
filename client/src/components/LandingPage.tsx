import { useEffect, useRef } from "react";
import { BookOpen, Check, Code2, Send, Sparkles, X } from "lucide-react";
import { CosmiumNav, CoverStrip, StartLink, Cover, covers } from "./CosmiumBrand";
import PricingPage from "./PricingPage";
import PublicFooter from "./PublicFooter";

function WorkspacePreview() {
  return (
    <div className="landing-preview" aria-hidden="true">
      <div className="preview-bar"><div className="preview-dots"><i /><i /><i /></div><span>YOUR WORKSPACE</span><span className="preview-bar-right"><i /> SAVED</span></div>
      <div className="preview-body">
        <div className="preview-explorer"><div className="preview-label">EXPLORER</div><div className="preview-folder">⌄ &nbsp; YOUR PROJECT</div><div className="preview-file muted">⌁ &nbsp; package.json</div><div className="preview-file muted">⌄ &nbsp; src</div><div className="preview-file active"><Code2 size={13} /> &nbsp; index.ts</div><div className="preview-file muted">⌁ &nbsp; styles.css</div></div>
        <div className="preview-editor"><div className="preview-editor-tab"><Code2 size={13} /> index.ts <span>×</span></div><div className="preview-code"><div><i>1</i><span><em>const</em> idea = <b>"something good"</b>;</span></div><div><i>2</i><span /></div><div><i>3</i><span><em>function</em> <strong>build</strong>(idea) {'{'}</span></div><div><i>4</i><span> &nbsp; <em>return</em> idea.<strong>takeShape</strong>();</span></div><div><i>5</i><span>{'}'}</span></div><div><i>6</i><span /></div><div><i>7</i><span className="preview-comment">// one step at a time</span></div><div><i>8</i><span><strong>build</strong>(idea);<span className="preview-cursor" /></span></div></div><div className="preview-editor-foot">✳ &nbsp; COSMIUM WORKSPACE <span>Ln 8, Col 13</span></div></div>
        <div className="preview-path"><div className="preview-label">YOUR LEARNING PATH <BookOpen size={13} /></div><div className="preview-progress-label">YOUR PROGRESS <b>02 / 05</b></div><div className="preview-progress"><span /></div><div className="preview-step-tag">● &nbsp; CURRENT STEP</div><div className="preview-step-number">STEP 02 / 05</div><h3>Bring your idea to life.</h3><p>Now let’s start building the part you imagined.</p><div className="preview-guide"><Sparkles size={14} /><div><b>THE BIG PICTURE</b><p>We’ll break this down together, one step at a time.</p></div></div><div className="preview-mini-row"><span><Check size={12} /></span> Set up your project</div><div className="preview-mini-row selected"><span>2</span> Start building</div></div>
      </div>
    </div>
  );
}

function QuestionPreview() {
  return (
    <div className="feature-window question-preview" aria-label="Example of the project questions screen">
      <div className="feature-window-bar"><span className="feature-window-dots"><i /><i /><i /></span><span>MAKE IT YOURS</span><span>01 / 03</span></div>
      <div className="question-preview-body">
        <span className="preview-eyebrow">✳ &nbsp; LET’S MAKE IT YOURS</span>
        <h3>A little more <span>about you.</span></h3>
        <p>A few quick questions help us shape your workspace.</p>
        <div className="question-preview-card">
          <span className="question-preview-count">QUESTION 01 <span>/ 03</span></span>
          <h4>How familiar are you with JavaScript?</h4>
          <div className="question-preview-option chosen"><i><b /></i> I’m just getting started <Check size={14} /></div>
          <div className="question-preview-option"><i /> I know the basics</div>
          <div className="question-preview-option"><i /> I’ve built a few things</div>
          <div className="question-preview-custom">Or tell us in your own words <span>Type your answer...</span></div>
        </div>
      </div>
    </div>
  );
}

function ChatPreview() {
  return (
    <div className="feature-window chat-preview" aria-label="Example of a question and answer in the learning companion">
      <div className="feature-window-bar"><span className="feature-window-dots"><i /><i /><i /></span><span>YOUR WORKSPACE</span><span>✳ COSMIUM</span></div>
      <div className="chat-preview-layout">
        <div className="chat-preview-code"><div className="chat-preview-tab"><Code2 size={13} /> stack.ts</div><pre><span>1</span> <em>class</em> Stack {'{'}{"\n"}<span>2</span>   items = [];{"\n"}<span>3</span>{"\n"}<span>4</span>   <strong>push</strong>(item) {'{'}{"\n"}<span>5</span>     <em>this</em>.items.push(item);{"\n"}<span>6</span>   {'}'}{"\n"}<span>7</span> {'}'}</pre><div className="chat-code-badge"><Sparkles size={13} /> Ask about selection</div></div>
        <div className="chat-preview-panel">
          <div className="chat-preview-heading"><span><Sparkles size={16} /></span><div><b>Your AI learning companion</b><small>Here when you need a hand</small></div></div>
          <div className="chat-preview-message user"><b>YOU</b><p>Why do we use push here?</p></div>
          <div className="chat-preview-message assistant"><b>COSMIUM</b><p><strong>push</strong> adds an item to the end of the array. In a stack, that’s the top—so the last item added is the first one you’ll take out.</p><p>Think of it like adding a plate to a stack.</p></div>
          <div className="chat-preview-input"><span>Ask a question about your code...</span><span><Send size={14} /></span></div>
          <small className="chat-preview-context">Your current step and saved code are shared for context.</small>
        </div>
      </div>
    </div>
  );
}

const steps = [
  { title: "Start where you are.", copy: "Tell Cosmium what you already know and what you want to learn. Choose an answer or write your own.", example: "See the questions", preview: QuestionPreview },
  { title: "Shape your path.", copy: "Cosmium turns your answers into a personalized learning path, with a project to help you practice at your own pace." },
  { title: "Learn by doing.", copy: "Write code, follow your next step, and track your progress in one workspace.", example: "Preview the workspace", preview: WorkspacePreview },
  { title: "Stuck? Ask away.", copy: "Select code or ask about a concept. Your AI companion uses your current step and saved code to explain it in context.", example: "See an example", preview: ChatPreview },
];

function Hero() {
  return (
    <section className="cos-hero">
      <CosmiumNav />
      <h1>Learn by building<br />with <em>AI by your side.</em></h1>
      <div className="cos-portrait">
        <CoverStrip />
        <img className="cos-bust" src="/cosmium-bust.webp" alt="" fetchPriority="high" />
      </div>
      <a className="cos-seal" href="#how-it-works" aria-label="See how it works">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs><path id="seal-circle" d="M60 60m-49 0a49 49 0 1 1 98 0a49 49 0 1 1 -98 0" /></defs>
          <text><textPath href="#seal-circle" textLength="306">COSMIUM · MADE FOR CURIOUS MINDS · </textPath></text>
        </svg>✦
      </a>
      <div className="cos-intro">
        <p>Learn coding at your own pace with a personalized path, hands-on practice, and an AI companion.</p>
        <StartLink />
      </div>
    </section>
  );
}

function Showcase() {
  return (
    <>
      <section className="cos-spin" id="workspace" aria-label="The Cosmium workspace">
        <div className="cos-stage">
          <h2>Your code, your learning path, and an <em>AI companion</em> together in one place.</h2>
          <a href="/workspace" className="cos-box" aria-label="Explore the workspace">
            {["Build", "Practice", "Ask", "Learn"].map((word, i) =>
              <div key={word} className={`box-face face-${i}`}><small>Cosmium Workspace</small>{word}</div>
            )}
          </a>
        </div>
      </section>
      <div className="cos-gallery" aria-hidden="true">
        <div className="cos-stage">
          {covers.map((_, i) => <Cover key={i} index={i} />)}
          <div className="cos-spark">✳</div>
        </div>
      </div>
    </>
  );
}

function Step({ index }: { index: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { title, copy, example, preview: Preview } = steps[index];
  return (
    <article className={`cos-step step-${index}`}>
      <h3>{title}</h3>
      <p>{copy}</p>
      {Preview && <>
        <button onClick={() => dialog.current?.showModal()}>{example} ↗</button>
        <dialog ref={dialog} aria-label={example}>
          <form method="dialog"><span>Illustrative example of the Cosmium experience</span><button aria-label="Close"><X /></button></form>
          <Preview />
        </dialog>
      </>}
    </article>
  );
}

function Roadmap() {
  return (
    <section className="cos-map" id="how-it-works">
      <h2>Four steps to<br /><em>learn by doing.</em></h2>
      <svg viewBox="0 0 1440 1820" preserveAspectRatio="none" aria-hidden="true">
        <path id="learning-line" pathLength="1" d="M-30 502 Q240 340 450 390 C650 435 815 890 665 890 C485 890 475 667 760 746 C1320 876 1510 1325 950 1400 C280 1490 525 1820 950 1790 Q1140 1790 1500 1730" />
        <use href="#learning-line" />
      </svg>
      {steps.map((step, i) => <span key={step.title} className={`cos-node node-${i}`}>0{i+1}</span>)}
      <div className="cos-ribbon" aria-hidden="true">{[1,2,3].map(i => <b key={i}>/// COSMIUM ///</b>)}</div>
      {steps.map((step, i) => <Step key={step.title} index={i} />)}
    </section>
  );
}

export default function LandingPage() {
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scenes = page.current!.querySelectorAll<HTMLElement>(".cos-spin, .cos-gallery, .cos-map");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const positions = new Map<HTMLElement, number>();
    let lastTime = 0;
    function update(time = performance.now()) {
      const ease = 1 - Math.exp(-Math.min(40, time - lastTime) / 95);
      lastTime = time;
      frame = 0;
      for (const scene of scenes) {
        const { top, height } = scene.getBoundingClientRect();
        const map = scene.id === "how-it-works";
        const distance = map ? height : height - window.innerHeight;
        const offset = map ? window.innerHeight * .78 : 0;
        const progress = Math.max(0, Math.min(1, (offset - top) / Math.max(1, distance)));
        const previous = positions.get(scene) ?? progress;
        const moving = !motion.matches && Math.abs(progress - previous) > .0002;
        const next = moving ? previous + (progress - previous) * ease : progress;
        positions.set(scene, next);
        scene.style.setProperty("--progress", String(motion.matches ? 1 : next));
        if (moving) schedule();
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div className="cos-home" id="top" ref={page}>
      <main>
        <Hero />
        <Showcase />
        <Roadmap />
        <section id="pricing" aria-label="Pricing" className="cos-pricing home-plans">
          <PricingPage embedded goHome={async () => { window.location.assign("/workspace"); }} />
        </section>
        <section className="cos-end">
          <h2>Ready to learn <em>something new?</em></h2>
          <p>Whatever you’re curious about, start there.</p>
          <StartLink />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
