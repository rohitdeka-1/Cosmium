import { useEffect, useRef } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Check, Code2, MessageCircle, Send, Sparkles } from "lucide-react";
import PublicHeader from "./PublicHeader";
import PublicFooter from "./PublicFooter";
import TypewriterWord from "./TypewriterWord";

const landingWords = ["building", "creating", "shaping", "making"];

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

function animateHeroRings(art: HTMLDivElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ripple = art.querySelector<HTMLElement>(".landing-art-ripple");
  if (!ripple) return;

  const options = { duration: 2200, easing: "cubic-bezier(.16, 1, .3, 1)" };
  for (const animation of ripple.getAnimations()) animation.cancel();
  ripple.animate([
    { opacity: 0, transform: "scale(.35)" },
    { opacity: .8, offset: .18 },
    { opacity: .6, offset: .48 },
    { opacity: 0, transform: "scale(1.55)" },
  ], options);
  for (const orbit of art.querySelectorAll<HTMLElement>(".landing-orbit")) {
    for (const animation of orbit.getAnimations()) animation.cancel();
    orbit.animate([
      { opacity: 0, transform: "scale(.72)" },
      { opacity: 1, offset: .45 },
      { opacity: 1, transform: "scale(1)" },
    ], options);
  }
}

export default function LandingPage() {
  const heroArt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (heroArt.current) animateHeroRings(heroArt.current);
  }, []);

  return (
    <div className="landing-page">
      <PublicHeader />
      <main>
        <section className="landing-hero landing-container">
          <div className="landing-hero-copy"><div className="landing-kicker"><span /> LEARN TO CODE WITH AI</div><h1>Learn by <TypewriterWord words={landingWords} /><br /><span>with AI by your side.</span></h1><p>Learn coding at your own pace with a personalized path, hands-on practice, and an AI companion to explain concepts along the way.</p><div className="landing-hero-actions"><a className="landing-button" href="/workspace">Start learning <ArrowRight size={17} /></a><a className="landing-text-link" href="#how-it-works">See how it works <ArrowDown size={15} /></a></div><div className="landing-hero-note"><span className="landing-note-icon"><Check size={13} /></span> Your curiosity. Your pace. Your learning space.</div></div>
          <div className="landing-hero-art" ref={heroArt} aria-hidden="true" onMouseEnter={(event) => animateHeroRings(event.currentTarget)}><div className="landing-art-ripple" /><div className="landing-orbit orbit-outer" /><div className="landing-orbit orbit-middle" /><div className="landing-orbit orbit-inner" /><div className="landing-planet"><span>✳</span></div><span className="landing-art-star star-a">✦</span><span className="landing-art-star star-b">✧</span><div className="landing-art-card art-card-top"><span><Code2 size={17} /></span><div><strong>Learn by doing</strong><small>Practice in your own workspace</small></div></div><div className="landing-art-card art-card-bottom"><span><MessageCircle size={17} /></span><div><strong>Ask your AI companion</strong><small>Get explanations as you learn</small></div></div></div>
        </section>
        <div className="showcase-roadmap landing-container" id="how-it-works">
        <section className="landing-workspace showcase-step showcase-step-one" id="workspace"><div className="landing-section-head"><div><div className="landing-kicker"><span /> YOUR SPACE TO LEARN</div><h2>A workspace made for <span>figuring it out.</span></h2></div><p>Your code, your learning path, and an AI learning companion—together in one place.</p></div><WorkspacePreview /><div className="landing-workspace-foot"><span><span className="landing-tiny-dot" /> A LITTLE STRUCTURE. A LOT OF POSSIBILITY.</span><a href="/workspace">Explore the workspace <ArrowUpRight size={14} /></a></div></section>
        <section className="landing-features" aria-label="More ways to learn">
          <div className="landing-feature-row showcase-step showcase-step-two">
            <div className="landing-feature-copy"><span className="feature-number">01 / MADE FOR YOU</span><h3>Start where <span>you are.</span></h3><p>Share what you already know and what you want to learn. Cosmium uses your answers to shape a learning path, with a project to help you practice.</p><div className="feature-detail"><Check size={15} /> Choose an answer or write your own</div><div className="feature-detail"><Check size={15} /> A learning path shaped around your goals</div></div>
            <QuestionPreview />
          </div>
          <div className="landing-feature-row feature-row-reverse showcase-step showcase-step-three">
            <div className="landing-feature-copy"><span className="feature-number">02 / LEARN WITH AI</span><h3>Stuck? Ask <span>away.</span></h3><p>Ask your AI companion questions and get explanations with your current step and saved code as context. You can even select a piece of code to ask about it.</p><div className="feature-detail"><Check size={15} /> Ask about your code or a concept</div><div className="feature-detail"><Check size={15} /> Keep learning in the same workspace</div></div>
            <ChatPreview />
          </div>
          <p className="feature-example-note">Illustrative examples of the Cosmium experience.</p>
        </section>
        </div>
        <section className="landing-final landing-container"><div className="landing-final-card"><div className="landing-final-orbit" /><div><div className="landing-kicker"><span /> YOUR NEXT LEARNING STEP IS WAITING</div><h2>Ready to learn<br /><span>something new?</span></h2><p>Whatever you’re curious about, start there.</p><a className="landing-button" href="/workspace">Start learning <ArrowRight size={17} /></a></div><div className="landing-final-mark" aria-hidden="true">✳</div></div></section>
      </main>
      <PublicFooter />
    </div>
  );
}
