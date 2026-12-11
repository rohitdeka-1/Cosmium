export type Formation = "orb"|"bust"|"keycap"|"monitor"|"learner"|"book"|"path"|"pair"|"ring";
export type Camera = [number,number,number]; // horizontal framing, vertical framing, zoom
type Scene = {id:string; name:string; start:number; end:number; title:string; emphasis:string; body:string; camera:Camera; backdrop:string; shape:Formation};
const backdrop=(shade:string,tint:string)=>`linear-gradient(120deg, ${shade} 12%, ${tint} 100%)`;
// Each scene carries its own gradient for both scrolling and static layouts.
export const scenes:Scene[]=[
 {id:"begin",name:"Begin",start:0,end:.075,title:"Learn by building",emphasis:"with AI by your side.",body:"Practice coding in your browser with a project of your own.",camera:[.28,0,1.14],backdrop:backdrop("#040711","#141d34"),shape:"orb"},
 {id:"workspace",name:"Learn",start:.075,end:.15,title:"Follow your",emphasis:"curiosity.",body:"Choose a project. Cosmium shapes a learning path around what you want to build.",camera:[.28,0,1.13],backdrop:backdrop("#051415","#133438"),shape:"bust"},
 {id:"build",name:"Build",start:.15,end:.233,title:"Small steps.",emphasis:"Real projects.",body:"Write a line of code, run it, and see what changes.",camera:[.28,0,1.05],backdrop:backdrop("#0b0e21","#232953"),shape:"monitor"},
 {id:"guide",name:"Ask",start:.233,end:.306,title:"Stuck?",emphasis:"Ask away.",body:"Select a line of code and ask your AI companion to explain it.",camera:[.28,0,.99],backdrop:backdrop("#150e1c","#39253e"),shape:"learner"},
 {id:"how-it-works",name:"Practice",start:.306,end:.886,title:"Four steps to",emphasis:"learn by doing.",body:"Start where you are. Build a little, ask a question, and carry what you learn into the next project.",camera:[.28,.02,1],backdrop:backdrop("#081510","#19352b"),shape:"path"},
 {id:"growth",name:"Grow",start:.886,end:.948,title:"Make room for",emphasis:"your next idea.",body:"Start free. Add credits when you need more tutorials or mentor questions.",camera:[0,0,1.05],backdrop:backdrop("#191216","#3b2925"),shape:"pair"},
 {id:"launch",name:"Start",start:.948,end:1,title:"Ready to learn",emphasis:"something new?",body:"Whatever you’re curious about, start there.",camera:[0,0,1],backdrop:backdrop("#0d0c19","#2d2448"),shape:"ring"},
];
export const steps=[
 ["Choose a project","Pick an idea you’d like to bring to life."],
 ["Write some code","Run a small experiment in your workspace."],
 ["Ask for a hint","Explore a tricky line with your AI companion."],
 ["Make it yours","Change a detail and see what you can build next."],
];
export const clamp=(x:number)=>Math.min(1,Math.max(0,x));
export function ease(x:number){const t=clamp(x);return t*t*(3-2*t);}
// A fixed scroll distance keeps the long practice scene's transition as short as the others.
export function sceneHandoff(index:number,progress:number){
  const scene=scenes[index];
  const halfWidth=.008;
  const entering=index>0 && progress<scene.start+halfWidth;
  const leaving=index<scenes.length-1 && progress>scene.end-halfWidth;
  const from=entering?scenes[index-1]:scene;
  const to=leaving?scenes[index+1]:scene;
  const boundary=entering?scene.start:scene.end;
  const mix=entering || leaving?ease((progress-boundary+halfWidth)/(2*halfWidth)):0;
  return {from,to,mix};
}

// Each checkpoint has an equal reading interval with a short handoff at its end.
export function practiceCheckpoint(local:number){
  const position=clamp((local-.12)/.78)*steps.length;
  const index=Math.min(steps.length-1,Math.floor(position));
  const travel=index+ease((position-index-.72)/.28);
  return {index:Math.min(steps.length-1,Math.round(travel)),path:Math.min(steps.length-1,travel)/(steps.length-1)};
}
