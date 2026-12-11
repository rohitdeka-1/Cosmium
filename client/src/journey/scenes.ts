export type Formation = "orb"|"bust"|"keycap"|"monitor"|"learner"|"book"|"path"|"pair"|"ring";
export type Camera = [number,number,number]; // horizontal framing, vertical framing, zoom
type Stop = [number,Formation];
type Scene = {id:string; name:string; start:number; end:number; title:string; emphasis:string; body:string; camera:Camera; backdrop:string; stops:Stop[]};
const backdrop=(shade:string,tint:string)=>`linear-gradient(120deg, ${shade} 12%, ${tint} 100%)`;
// Each scene carries its own gradient for both scrolling and static layouts.
export const scenes:Scene[]=[
 {id:"begin",name:"Begin",start:0,end:.145,title:"Learn by building",emphasis:"with AI by your side.",body:"Practice coding in your browser with a project of your own.",camera:[.28,0,1.14],backdrop:backdrop("#040711","#141d34"),stops:[[0,"orb"]]},
 {id:"workspace",name:"Learn",start:.145,end:.29,title:"Follow your",emphasis:"curiosity.",body:"Choose a project. Cosmium shapes a learning path around what you want to build.",camera:[.28,0,1.13],backdrop:backdrop("#051415","#133438"),stops:[[0,"bust"]]},
 {id:"build",name:"Build",start:.29,end:.45,title:"Small steps.",emphasis:"Real projects.",body:"Write a line of code, run it, and see what changes.",camera:[.28,0,1.05],backdrop:backdrop("#0b0e21","#232953"),stops:[[0,"keycap"],[.5,"monitor"]]},
 {id:"guide",name:"Ask",start:.45,end:.59,title:"Stuck?",emphasis:"Ask away.",body:"Select a line of code and ask your AI companion to explain it.",camera:[.28,0,.99],backdrop:backdrop("#150e1c","#39253e"),stops:[[0,"learner"]]},
 {id:"how-it-works",name:"Practice",start:.59,end:.78,title:"Four steps to",emphasis:"learn by doing.",body:"Start where you are. Build a little, ask a question, and carry what you learn into the next project.",camera:[.28,.02,1],backdrop:backdrop("#081510","#19352b"),stops:[[0,"book"],[.26,"path"]]},
 {id:"growth",name:"Grow",start:.78,end:.90,title:"Make room for",emphasis:"your next idea.",body:"Start free. Add credits when you need more tutorials or mentor questions.",camera:[0,0,1.05],backdrop:backdrop("#191216","#3b2925"),stops:[[0,"pair"]]},
 {id:"launch",name:"Start",start:.90,end:1,title:"Ready to learn",emphasis:"something new?",body:"Whatever you’re curious about, start there.",camera:[0,0,1],backdrop:backdrop("#0d0c19","#2d2448"),stops:[[0,"ring"]]},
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
