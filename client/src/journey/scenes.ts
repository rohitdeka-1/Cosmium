export type Formation = "orb"|"bust"|"keycap"|"monitor"|"learner"|"book"|"path"|"pair"|"ring";
export type Camera = [number,number,number]; // horizontal framing, vertical framing, zoom
type Stop = [number,Formation];
type Scene = {id:string; name:string; start:number; end:number; title:string; emphasis:string; body:string; camera:Camera; backdrop:number; stops:Stop[]};
// Edit copy, timing, camera framing and navy-to-cobalt blend together.
export const scenes:Scene[]=[
 {id:"begin",name:"Begin",start:0,end:.12,title:"Learn by building",emphasis:"with AI by your side.",body:"A workspace for your code, a path shaped around you, and a companion when you need a hand.",camera:[.28,0,1.14],backdrop:0,stops:[[0,"orb"]]},
 {id:"workspace",name:"Learn",start:.12,end:.24,title:"Follow your",emphasis:"curiosity.",body:"Begin with something you want to make. We’ll build a learning path around it.",camera:[.28,0,1.13],backdrop:1,stops:[[0,"bust"]]},
 {id:"build",name:"Build",start:.24,end:.36,title:"Small steps.",emphasis:"Real projects.",body:"Write a line, run it, and see what changes. Each experiment makes the next one easier.",camera:[.28,0,1.05],backdrop:.75,stops:[[0,"keycap"],[.5,"monitor"]]},
 {id:"guide",name:"Ask",start:.36,end:.48,title:"Stuck?",emphasis:"Ask away.",body:"Bring your code and your questions. Your AI companion helps you work out what to try next.",camera:[.28,0,.99],backdrop:.28,stops:[[0,"learner"]]},
 {id:"how-it-works",name:"Practice",start:.48,end:.76,title:"Four steps to",emphasis:"learn by doing.",body:"Start where you are. Build a little, ask a question, and carry what you learn into the next project.",camera:[.28,.02,1],backdrop:0,stops:[[0,"book"],[.12,"path"]]},
 {id:"growth",name:"Grow",start:.76,end:.88,title:"Make room for",emphasis:"your next idea.",body:"Start for free. Choose more space for guided tutorials and mentor questions as your projects grow.",camera:[0,0,1.05],backdrop:.6,stops:[[0,"pair"]]},
 {id:"launch",name:"Start",start:.88,end:1,title:"Ready to learn",emphasis:"something new?",body:"Whatever you’re curious about, start there.",camera:[0,0,1],backdrop:0,stops:[[0,"ring"]]},
];
export const steps=[
 ["Choose a project","Pick an idea you’d like to bring to life."],
 ["Write some code","Run a small experiment in your workspace."],
 ["Ask for a hint","Explore a tricky line with your AI companion."],
 ["Make it yours","Change a detail and see what you can build next."],
];
export const clamp=(x:number)=>Math.min(1,Math.max(0,x));
export function ease(x:number){const t=clamp(x);return t*t*(3-2*t);}
export const keyframes=scenes.flatMap(s=>s.stops.map(([offset,shape])=>({at:s.start+(s.end-s.start)*offset,shape})));

// Give each step a reading interval before moving the book toward the next node.
export function practicePosition(local:number){
  const phase=clamp((local-.14)/.74)*steps.length;
  const index=Math.min(steps.length-1,Math.floor(phase));
  return Math.min(steps.length-1,index+ease((phase-index-.68)/.32));
}
