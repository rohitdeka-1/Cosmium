import { useEffect,useRef,type CSSProperties } from "react";
import { CosmiumNav,StartLink } from "./CosmiumBrand";
import PublicFooter from "./PublicFooter";
import { scenes,steps } from "../journey/scenes";
import { assemblyRenderer } from "../journey/assemblyRenderer";
import { startJourney } from "../journey/start";
import "../styles/journey-theme.css";
import "../styles/particle-journey.css";

function Words({text}:{text:string}){
  return text.split(" ").map((word,i)=><span key={i}>{i>0 && " "}<span className="journey-word">{word}</span></span>);
}
function Illustration({index}:{index:number}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const engine=assemblyRenderer(ref.current!);
    engine?.resize(480,360,1.5);
    engine?.draw(index,0,240,175,58,scenes[index].start,0,0);
  },[index]);
  return <canvas className="static-object" ref={ref} aria-hidden="true"/>;
}
export default function LandingPage(){
  const track=useRef<HTMLDivElement>(null);
  useEffect(()=>startJourney(track.current!),[]);
  return <div className="cos-home particle-landing" id="top" style={{"--footer-background":scenes[scenes.length-1].backdrop} as CSSProperties}>
    <main><div className="journey-track" ref={track}><div className="journey-stage">
      <CosmiumNav journey/>
      <div className="journey-art" aria-hidden="true"/>
      {scenes.map((s,i)=>{
        const H=i===0?"h1":"h2";
        return <section key={s.id} className={"journey-copy scene-"+s.id} id={s.id} style={{"--scene-background":s.backdrop} as CSSProperties}>
          <Illustration index={i}/>
          <div className="journey-caption"><H aria-label={s.title+" "+s.emphasis}><Words text={s.title}/>{" "}<em><Words text={s.emphasis}/></em></H>{s.id!=="how-it-works" && <p>{s.body}</p>}
            {s.id==="launch" && <StartLink/>}
            {s.id==="growth" && <a className="cos-start" href="/pricing">Explore pricing ↗</a>}
            {s.id==="how-it-works" && <ol className="journey-steps">{steps.map(([title,copy],j)=><li key={title} className="path-step"><b>0{j+1}</b><div><strong>{title}</strong><p>{copy}</p></div></li>)}</ol>}
          </div>
        </section>;
      })}
      <nav className="journey-index" aria-label="Jump to a scene">{scenes.map(s=><a key={s.id} href={"#"+s.id} aria-label={s.name}><i/></a>)}</nav>
    </div></div></main><PublicFooter journey/>
  </div>;
}
