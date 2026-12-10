import { useState } from "react";
import type { Formation } from "../journey/scenes";

const pips = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];

function Die({ value }: { value: number }) {
  return <div className="lesson-die" aria-hidden="true">
    {[value,6,3].map((face,index)=><div key={index} className={"die-face face-side-"+index}>
      {Array.from({length:9},(_,i)=><i key={i} className={pips[face-1].includes(i)?"pip":undefined}/>)}
    </div>)}
  </div>;
}

export default function LearningArtifact({ formation }: { formation: Formation }) {
  const [roll,setRoll]=useState(4);
  let object;
  switch(formation){
    case "dot": object=<img className="lesson-portrait" src="/cosmium-bust.webp" alt="" fetchPriority="high"/>; break;
    case "line": object=<div className="lesson-sheet"><small>dice.py</small><pre><b>from</b> random <b>import</b> randint{"\n\n"}roll = randint(<b>1</b>, <b>6</b>){"\n"}print(roll)</pre></div>; break;
    case "sphere": object=<div className="lesson-output"><Die value={4}/><code>Output · 4</code></div>; break;
    case "orbit": object=<div className="lesson-sheet lesson-hint"><small>AI companion</small><strong>Why start at 1?</strong><p>A die has six faces, numbered 1 through 6. Both ends of the range count.</p><code>randint(1, 6)</code></div>; break;
    case "constellation": object=<div className="lesson-sheet lesson-notes"><small>Practice notebook</small><strong>Change the die.</strong><p>What would you change to roll a twenty-sided die?</p><code>randint(1, <b>20</b>)</code></div>; break;
    case "ring": object=<div className="lesson-sheet lesson-project"><small>Your dice roller</small><Die value={roll}/><output aria-live="polite">You rolled {roll}</output><button onClick={()=>setRoll(1+Math.floor(Math.random()*6))}>Roll the die ↻</button></div>; break;
  }
  return <div className={"lesson-art lesson-"+formation}>{object}</div>;
}
