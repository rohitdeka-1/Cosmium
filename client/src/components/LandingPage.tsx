import { useEffect,useRef } from "react";
import { CosmiumNav,Cover,StartLink } from "./CosmiumBrand";
import PublicFooter from "./PublicFooter";
import { scenes,steps } from "../journey/scenes";
import { assets } from "../journey/assets/catalog";
import { startJourney } from "../journey/start";
import "../styles/journey-theme.css";
import "../styles/particle-journey.css";

function Words({text}:{text:string}){
  return text.split(" ").map((word,i)=><span key={i}>{i>0 && " "}<span className="journey-word">{word}</span></span>);
}
function Badge(){
  return <a className="cos-seal" aria-label="Discover how Cosmium works" href="#how-it-works"><svg viewBox="0 0 120 120" aria-hidden="true">
    <defs><path id="morph-seal" d="M60 60m-49 0a49 49 0 1 1 98 0a49 49 0 1 1 -98 0"/></defs>
    <text><textPath href="#morph-seal" textLength="306">COSMIUM · MADE FOR CURIOUS MINDS · </textPath></text></svg>✦</a>;
}
function Illustration({id}:{id:string}){
  const photo=id==="workspace"?assets.bust:id==="build"?assets.monitor:id==="guide"?assets.learner:id==="how-it-works"?assets.book:null;
  if(photo)return <img className="static-object" src={photo.image} alt=""/>;
  if(id==="growth")return <div className="static-pair"><img src={assets.keycap.image} alt=""/><img src={assets.monitor.image} alt=""/></div>;
  return <div className={"static-object static-"+id}/>;
}
export default function LandingPage(){
  const track=useRef<HTMLDivElement>(null);
  useEffect(()=>startJourney(track.current!),[]);
  return <div className="cos-home particle-landing" id="top">
    <main><div className="journey-track" ref={track}><div className="journey-stage">
      <CosmiumNav journey/>
      <div className="journey-marquee" aria-hidden="true" hidden>Your code, your learning path, and an <em>AI companion</em> together in one place.</div>
      <div className="journey-art" aria-hidden="true"/>
      <div className="path-checkpoints" hidden>{steps.map(([title],i)=><button key={title} type="button" aria-label={`Step ${i+1}: ${title}`}>0{i+1}</button>)}</div>
      <div className="load-indicator" role="status">Preparing the particles…</div>
      {scenes.map((s,i)=>{
        const H=i===0?"h1":"h2";
        return <section key={s.id} className={"journey-copy scene-"+s.id} id={s.id}>
          <Illustration id={s.id}/>
          {s.id==="begin" && <><div className="cover-rail" aria-hidden="true">{[0,1,2,4,5,6,3].map(n=><Cover key={n} index={n}/>)}</div><Badge/></>}
          {s.id==="guide" && <><div className="mentor-note">“What did you expect this line to do?”</div><div className="mentor-note second-hint">Try changing one variable.</div></>}
          <div className="journey-caption"><H aria-label={s.title+" "+s.emphasis}><Words text={s.title}/>{" "}<em><Words text={s.emphasis}/></em></H><p>{s.body}</p>
            {i===0 || s.id==="launch" ? <StartLink label={i===0?"Get started":"Start learning"}/> : null}
            {s.id==="growth" && <a className="cos-start" href="/pricing">Explore pricing ↗</a>}
            {s.id==="build" && <div className="build-label" aria-hidden="true"><span>Build</span><span>Ask</span></div>}
            {s.id==="how-it-works" && <ol className="journey-steps">{steps.map(([title,copy],j)=><li key={title} className="path-step"><b aria-label={"Step "+(j+1)}>0{j+1}</b><div><strong>{title}</strong><p>{copy}</p></div></li>)}</ol>}
          </div>
        </section>;
      })}
      <nav className="journey-index" aria-label="Jump to a scene">{scenes.map(s=><a key={s.id} href={"#"+s.id} aria-label={s.name}><i/></a>)}</nav>
    </div></div></main><PublicFooter journey/>
  </div>;
}
