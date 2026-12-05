import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Braces, Check, Code2, MessageCircle, Sparkles } from "lucide-react";
import PublicHeader from "./PublicHeader";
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

const steps = [
  { number: "01", icon: Braces, title: "Start with an idea", text: "Tell Cosmium what you want to learn or build. Your project starts with what matters to you." },
  { number: "02", icon: BookOpen, title: "Follow your path", text: "Get a project and a learning path broken into clear, manageable steps." },
  { number: "03", icon: MessageCircle, title: "Learn as you build", text: "Write real code in your workspace and ask for a hand whenever you need one." },
];

export default function LandingPage() {
  return (
    <div className="landing-page">
      <PublicHeader />
      <main>
        <section className="landing-hero landing-container">
          <div className="landing-hero-copy"><div className="landing-kicker"><span /> A BETTER WAY TO LEARN TO CODE</div><h1>Learn by <TypewriterWord words={landingWords} /><br /><span>something that’s yours.</span></h1><p>Turn an idea into a project, with a learning path and a little guidance along the way.</p><div className="landing-hero-actions"><a className="landing-button" href="/workspace">Start building <ArrowRight size={17} /></a><a className="landing-text-link" href="#how-it-works">See how it works <ArrowDown size={15} /></a></div><div className="landing-hero-note"><span className="landing-note-icon"><Check size={13} /></span> Your idea. Your pace. Your workspace.</div></div>
          <div className="landing-hero-art" aria-hidden="true"><div className="landing-orbit orbit-outer" /><div className="landing-orbit orbit-middle" /><div className="landing-orbit orbit-inner" /><div className="landing-planet"><span>✳</span></div><span className="landing-art-star star-a">✦</span><span className="landing-art-star star-b">✧</span><div className="landing-art-card art-card-top"><span><Code2 size={17} /></span><div><strong>Make it real</strong><small>Learn in your own workspace</small></div></div><div className="landing-art-card art-card-bottom"><span><MessageCircle size={17} /></span><div><strong>Find your way</strong><small>Get help when you need it</small></div></div></div>
        </section>
        <div className="landing-ticker"><div className="landing-container"><span>IDEAS ARE BETTER BUILT</span><i>✳</i><span>LEARN BY DOING</span><i>✳</i><span>MAKE IT YOURS</span><i>✳</i><span>ONE STEP AT A TIME</span></div></div>
        <section className="landing-workspace landing-container" id="workspace"><div className="landing-section-head"><div><div className="landing-kicker"><span /> YOUR SPACE TO BUILD</div><h2>A workspace made for <span>figuring it out.</span></h2></div><p>Your code, your learning path, and a mentor when you need one—together in one place.</p></div><WorkspacePreview /><div className="landing-workspace-foot"><span><span className="landing-tiny-dot" /> A LITTLE STRUCTURE. A LOT OF POSSIBILITY.</span><a href="/workspace">Explore the workspace <ArrowUpRight size={14} /></a></div></section>
        <section className="landing-approach" id="how-it-works"><div className="landing-container"><div className="landing-section-head"><div><div className="landing-kicker"><span /> THE COSMIUM APPROACH</div><h2>From “what if” to <span>“I made this.”</span></h2></div><p>Learning doesn’t have to start with a blank screen. We’ll help you find a first step.</p></div><div className="landing-steps">{steps.map(({number, icon: Icon, title, text}) => <article className="landing-step" key={number}><div className="landing-step-top"><span>{number} / 03</span><Icon size={19} /></div><h3>{title}</h3><p>{text}</p></article>)}</div></div></section>
        <section className="landing-final landing-container"><div className="landing-final-card"><div className="landing-final-orbit" /><div><div className="landing-kicker"><span /> YOUR NEXT PROJECT IS WAITING</div><h2>Ready to make<br /><span>something of it?</span></h2><p>Whatever you’re curious about, start there.</p><a className="landing-button" href="/workspace">Start building <ArrowRight size={17} /></a></div><div className="landing-final-mark" aria-hidden="true">✳</div></div></section>
      </main>
      <footer className="landing-footer landing-container"><a href="/" className="public-logo"><span className="footer-brand">cosmium<span>.</span></span></a><span>MADE FOR LEARNING BY DOING</span><div><a href="/#how-it-works">How it works</a><a href="/pricing">Pricing</a><a href="/workspace?mode=login">Sign in</a></div></footer>
    </div>
  );
}
