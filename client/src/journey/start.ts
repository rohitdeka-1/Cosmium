import { assemblyRenderer } from "./assemblyRenderer";
import { scenes, ease, clamp } from "./scenes";
import { journeyScroll } from "./scroll";
import { sceneText } from "./text";

export function startJourney(container: HTMLElement) {
  const stage=container.querySelector<HTMLElement>(".journey-stage")!;
  const mount=stage.querySelector<HTMLElement>(".journey-art")!;
  const phone=matchMedia("(max-width: 767px)");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const listeners=new AbortController();
  let cleanup=()=>{};
  function setup(){
    cleanup();
    if(reduce.matches) return;
    const canvas=document.createElement("canvas");
    const engine=assemblyRenderer(canvas);
    if(!engine)return;
    mount.replaceChildren(canvas);
    container.classList.add("animated-journey");
    const scroll=journeyScroll(container,stage);
    const updateText=sceneText(stage);
    const state={progress:scroll.read(),x:0,y:0};
    let velocity=0, lastTextProgress=-1, backgroundScene=-1;
    let targetX=0,targetY=0,frame=0,previous=0,visible=true;
    let width=1,height=1,idle=0;
    function resizeCanvas(){
      width=stage.clientWidth;height=stage.clientHeight;
      const dpr=Math.min(devicePixelRatio,phone.matches?1.5:2);
      engine!.resize(width,height,dpr);
    }
    const objectHeight=[.53,.53,.53,.53,.53,.71,.78];
    const events=new AbortController(), options={signal:events.signal};
    function draw(time:number){
      frame=0;
      if(document.hidden || !visible) return;
      const dt=previous?Math.min(.05,(time-previous)/1000):1/60;
      previous=time;
      const target=scroll.read();
      const follow=1-Math.exp(-dt*22);
      // Critically damped spring: retain velocity as wheel and touch events arrive.
      const offset=state.progress-target;
      const frequency=17;
      const decay=Math.exp(-frequency*dt);
      const step=(velocity+frequency*offset)*dt;
      state.progress=clamp(target+(offset+step)*decay);
      velocity=(velocity-frequency*step)*decay;
      if(Math.abs(target-state.progress)<.00001 && Math.abs(velocity)<.0002){
        state.progress=target;
        velocity=0;
      }
      const progress=state.progress;
      const upcoming=scenes.findIndex(scene=>progress<scene.end);
      const index=upcoming<0?scenes.length-1:upcoming;
      const scene=scenes[index];
      const local=clamp((progress-scene.start)/(scene.end-scene.start));
      const next=scenes[Math.min(index+1,scenes.length-1)];
      const travel=clamp((local-.32)/.68);
      const blend=ease(travel);
      const camera=scene.camera,up=next.camera;
      const cx=width*(phone.matches?.5:.5+.76*(camera[0]+(up[0]-camera[0])*blend));
      const centerY=objectHeight[index]+(objectHeight[Math.min(index+1,scenes.length-1)]-objectHeight[index])*blend;
      const cy=height*(phone.matches?.35:centerY);
      const zoom=camera[2]+(up[2]-camera[2])*blend;
      const unit=Math.min(height*(phone.matches?.085:.11),width*(phone.matches?.14:.085))*zoom;
      state.x+=(targetX-state.x)*follow;
      state.y+=(targetY-state.y)*follow;
      idle+=dt;
      if(index===0 || progress!==lastTextProgress || Math.abs(targetX-state.x)+Math.abs(targetY-state.y)>.00001){
        engine!.draw(index,travel,cx,cy,unit,progress,state.x+state.y*.3,idle);
      }
      if(progress!==lastTextProgress){
        if(backgroundScene!==index){
          stage.style.setProperty("--current-background",scene.backdrop);
          stage.style.setProperty("--next-background",next.backdrop);
          backgroundScene=index;
        }
        stage.style.setProperty("--background-blend",String(blend));
        updateText(index,local);
        lastTextProgress=progress;
      }
      if(index===0 || velocity!==0 || state.progress!==target || Math.abs(targetX-state.x)+Math.abs(targetY-state.y)>.00001) frame=requestAnimationFrame(draw);
    }
    function wake(){
      cancelAnimationFrame(frame); previous=0;
      if(visible && !document.hidden) frame=requestAnimationFrame(draw);
    }
    function schedule(){if(!frame)wake();}
    window.addEventListener("scroll",schedule,{...options,passive:true});
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();});
    observer.observe(container);
    const resize=new ResizeObserver(()=>{ scroll.measure();resizeCanvas();lastTextProgress=-1;wake(); });
    resize.observe(stage);
    resizeCanvas();
    function gotoHash(hash:string,behavior:ScrollBehavior){
      const scene=scenes.find(item=>hash==="#"+item.id);
      if(!scene) return false;
      const dest=scene.start+(scene.end-scene.start)*(scene===scenes[0]?0:.25);
      scroll.go(dest,behavior);
      if(behavior==="instant")state.progress=dest;
      return true;
    }
    function hashChange(){ gotoHash(location.hash,"instant"); }
    document.addEventListener("click",event=>{
      if(event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor=(event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if(!anchor || anchor.origin!==location.origin || anchor.pathname!==location.pathname) return;
      if(gotoHash(anchor.hash,"smooth")){
        event.preventDefault();
        history.pushState(null,"",anchor.hash);
      }
    },options);
    window.addEventListener("hashchange",hashChange,options);
    stage.addEventListener("pointermove",event=>{
      if(event.pointerType!=="mouse" || phone.matches) return;
      const max=Math.PI/90;
      targetX=(2*event.clientX/window.innerWidth-1)*max;
      targetY=(2*event.clientY/window.innerHeight-1)*max;
      schedule();
    },options);
    stage.addEventListener("pointerleave",()=>{targetX=0;targetY=0;schedule();},options);
    document.addEventListener("visibilitychange",wake,options);
    wake();
    hashChange();
    cleanup=()=>{
      cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect();
      events.abort(); mount.replaceChildren();
      container.classList.remove("animated-journey");
      for(const element of stage.querySelectorAll<HTMLElement>(".journey-copy,.journey-word")){
        element.hidden=false; element.inert=false; element.removeAttribute("style");
      }
      cleanup=()=>{};
    };
  }
  setup();
  for(const query of [phone,reduce]) query.addEventListener("change",setup,{signal:listeners.signal});
  return ()=>{listeners.abort();cleanup();container.classList.remove("loading-journey");};
}
