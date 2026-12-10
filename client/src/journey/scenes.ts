export type Formation = "orb"|"bust"|"keycap"|"monitor"|"learner"|"book"|"path"|"pair"|"ring";
export type Camera = [number,number,number]; // horizontal framing, vertical framing, zoom
type Stop = [number,Formation];
type Scene = {id:string; name:string; start:number; end:number; title:string; emphasis:string; body:string; camera:Camera; backdrop:number; stops:Stop[]};
// Edit copy, timing, camera framing and navy-to-cobalt blend together.
export const scenes:Scene[]=[
 {id:"begin",name:"Begin",start:0,end:.145,title:"Learn by building",emphasis:"with AI by your side.",body:"A workspace for your code, a path shaped around you, and a companion when you need a hand.",camera:[.28,0,1.14],backdrop:0,stops:[[0,"orb"]]},
 {id:"workspace",name:"Learn",start:.145,end:.29,title:"Follow your",emphasis:"curiosity.",body:"Begin with something you want to make. We’ll build a learning path around it.",camera:[.28,0,1.13],backdrop:1,stops:[[0,"bust"]]},
 {id:"build",name:"Build",start:.29,end:.45,title:"Small steps.",emphasis:"Real projects.",body:"Write a line, run it, and see what changes. Each experiment makes the next one easier.",camera:[.28,0,1.05],backdrop:.75,stops:[[0,"keycap"],[.5,"monitor"]]},
 {id:"guide",name:"Ask",start:.45,end:.59,title:"Stuck?",emphasis:"Ask away.",body:"Bring your code and your questions. Your AI companion helps you work out what to try next.",camera:[.28,0,.99],backdrop:.28,stops:[[0,"learner"]]},
 {id:"how-it-works",name:"Practice",start:.59,end:.78,title:"Four steps to",emphasis:"learn by doing.",body:"Start where you are. Build a little, ask a question, and carry what you learn into the next project.",camera:[.28,.02,1],backdrop:0,stops:[[0,"book"],[.26,"path"]]},
 {id:"growth",name:"Grow",start:.78,end:.90,title:"Make room for",emphasis:"your next idea.",body:"Start for free. Choose more space for guided tutorials and mentor questions as your projects grow.",camera:[0,0,1.05],backdrop:.6,stops:[[0,"pair"]]},
 {id:"launch",name:"Start",start:.90,end:1,title:"Ready to learn",emphasis:"something new?",body:"Whatever you’re curious about, start there.",camera:[0,0,1],backdrop:0,stops:[[0,"ring"]]},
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
