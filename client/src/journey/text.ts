import { ease, scenes, practicePosition } from "./scenes";
export function sceneText(stage:HTMLElement){
 const panels=[...stage.querySelectorAll<HTMLElement>(".journey-copy")];
 const words=panels.map(p=>[...p.querySelectorAll<HTMLElement>(".journey-word")]);
 const dots=[...stage.querySelectorAll<HTMLAnchorElement>(".journey-index a")];
 const steps=[...stage.querySelectorAll<HTMLElement>(".path-step")];
 const marquee=stage.querySelector<HTMLElement>(".journey-marquee")!;
 let active=-1;
 return (index:number,local:number)=>{
   if(active!==index){
     panels.forEach((p,i)=>{p.hidden=i!==index;p.inert=i!==index;dots[i].toggleAttribute("aria-current",i===index);});
     active=index;
   }
   const enter=index===0?1:ease(local/.2),exit=index===scenes.length-1?0:ease((local-.8)/.2);
   marquee.hidden=scenes[index].id!=="workspace";
   if(!marquee.hidden){
     marquee.style.opacity=String(enter*(1-exit));
     marquee.style.setProperty("--local",String(local));
   }
   const panel=panels[index];
   panel.style.opacity=String(enter*(1-exit));
   panel.style.setProperty("--lift",40*(1-enter-exit)+"px");
   panel.style.setProperty("--local",String(local));
   words[index].forEach((word,i)=>{
     const show=index===0?1:ease((local-i*.013)/Math.max(.08,.2-i*.013));
     word.style.opacity=String(show);word.style.transform="translateY("+((1-show)*14)+"px)";
   });
   if(scenes[index].id==="how-it-works"){
     const current=Math.round(practicePosition(local));
     steps.forEach((s,i)=>s.classList.toggle("is-current",i===current));
   }
 };
}
