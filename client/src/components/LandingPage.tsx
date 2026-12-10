import { useEffect, useRef } from "react";
import { CosmiumNav, StartLink } from "./CosmiumBrand";
import LearningArtifact from "./LearningArtifact";
import PublicFooter from "./PublicFooter";
import PricingPage from "./PricingPage";
import { scenes } from "../journey/scenes";
import { startJourney } from "../journey/start";
import "../styles/particle-journey.css";

function Words({text}: {text:string}) {
  return text.split(" ").map((word,index)=><span key={index}>{index>0 && " "}<span className="journey-word">{word}</span></span>);
}

export default function LandingPage() {
  const journey=useRef<HTMLDivElement>(null);
  useEffect(()=>startJourney(journey.current!),[]);
  return (
    <div className="cos-home particle-landing" id="top">
      <main>
        <div className="journey-track" ref={journey}>
          <div className="journey-stage">
            <canvas aria-hidden="true" />
            <CosmiumNav />
            {scenes.map((scene,i)=>{
              const Heading=i===0?"h1":"h2";
              return (
                <section className="journey-copy" id={scene.id} key={scene.id}>
                  <div className="lesson-caption"><Heading aria-label={scene.title+" "+scene.emphasis}>
                    <Words text={scene.title}/>{" "}<em><Words text={scene.emphasis}/></em>
                  </Heading>
                  <p>{scene.body}</p>
                  {i===0 || i===scenes.length-1 ? <StartLink /> : null}
                  </div>
                  <LearningArtifact formation={scene.formation}/>
                </section>
              );
            })}
            <nav className="journey-index" aria-label="Jump to a scene">
              {scenes.map(scene=><a key={scene.id} href={"#"+scene.id} aria-label={scene.name}><i/>{scene.name}</a>)}
            </nav>
          </div>
        </div>
        <section id="pricing" aria-label="Pricing" className="cos-pricing home-plans">
          <PricingPage embedded goHome={async()=>{window.location.assign("/workspace");}} />
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
