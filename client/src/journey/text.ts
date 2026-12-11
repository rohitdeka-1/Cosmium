import { ease, scenes, practiceCheckpoint } from "./scenes";
export function sceneText(stage:HTMLElement){
 const panels=[...stage.querySelectorAll<HTMLElement>(".journey-copy")];
 const words=panels.map(p=>[...p.querySelectorAll<HTMLElement>(".journey-word")]);
 const dots=[...stage.querySelectorAll<HTMLAnchorElement>(".journey-index a")];
 const steps=[...stage.querySelectorAll<HTMLElement>(".path-step")];
 let active=-1;
 return (index:number,local:number)=>{
   if(active!==index){
     panels.forEach((p,i)=>{p.hidden=i!==index;p.inert=i!==index;dots[i].toggleAttribute("aria-current",i===index);});
     active=index;
   }
   const practice=scenes[index].id==="how-it-works";
   const enterTime=practice?.09:.2;
   const enter=index===0?1:ease(local/enterTime),exit=index===scenes.length-1?0:ease((local-(1-enterTime))/enterTime);
   const panel=panels[index];
   panel.style.opacity=String(enter*(1-exit));
   panel.style.setProperty("--lift",40*(1-enter-exit)+"px");
   panel.style.setProperty("--local",String(local));
   words[index].forEach((word,i)=>{
     const show=index===0?1:ease((local-i*.008)/Math.max(.03,enterTime-i*.008));
     word.style.opacity=String(show);word.style.transform="translateY("+((1-show)*14)+"px)";
   });
   if(scenes[index].id==="how-it-works"){
     const current=practiceCheckpoint(local).index;
     steps.forEach((s,i)=>s.classList.toggle("is-current",i===current));
   }
 };
}
