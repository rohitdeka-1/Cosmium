import { canvasRenderer } from "./canvasRenderer";
import { particleRenderer } from "./renderer";
import { scenes, clamp } from "./scenes";
import { journeyScroll } from "./scroll";
import { sceneText } from "./text";

export function startJourney(container: HTMLElement) {
  const stage=container.querySelector<HTMLElement>(".journey-stage")!;
  let canvas=stage.querySelector("canvas")!;
  let useSoftware=false;
  const phone=matchMedia("(max-width: 767px)");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const listeners=new AbortController();
  let cleanup=()=>{};
  function setup(){
    cleanup();
    if(reduce.matches) return;
    // A canvas that has acquired WebGL cannot acquire a 2D context.
    function freshCanvas() {
      const replacement=canvas.cloneNode(false) as HTMLCanvasElement;
      canvas.replaceWith(replacement);
      canvas=replacement;
    }
    freshCanvas();
    let engine=useSoftware ? null : particleRenderer(canvas,phone.matches);
    if(!engine){
      freshCanvas();
      engine=canvasRenderer(canvas,phone.matches);
    }
    if(!engine) return;
    container.classList.add("animated-journey");
    const scroll=journeyScroll(container,stage);
    const updateText=sceneText(stage);
    const state={progress:scroll.read(),x:0,y:0};
    let velocity=0, lastTextProgress=-1;
    let targetX=0,targetY=0,frame=0,previous=0,visible=true,idleTime=0;
    const events=new AbortController(), options={signal:events.signal};
    function draw(time:number){
      frame=0;
      if(document.hidden || !visible) return;
      const dt=previous?Math.min(.05,(time-previous)/1000):1/60;
      previous=time;
      idleTime+=dt;
      const target=scroll.read();
      const follow=1-Math.exp(-dt*22);
      // Critically damped spring: retain velocity as wheel and touch events arrive.
      const offset=state.progress-target;
      const frequency=21;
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
      if(phone.matches){
        targetX=Math.sin(idleTime*.27)*.012;
        targetY=Math.cos(idleTime*.22)*.012;
      }
      state.x+=(targetX-state.x)*follow;
      state.y+=(targetY-state.y)*follow;
      engine!.draw(index,local,progress,state.x,state.y,idleTime);
      if(progress!==lastTextProgress){
        updateText(index,local);
        lastTextProgress=progress;
      }
      frame=requestAnimationFrame(draw);
    }
    function wake(){
      cancelAnimationFrame(frame); previous=0;
      if(visible && !document.hidden) frame=requestAnimationFrame(draw);
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();});
    observer.observe(container);
    const resize=new ResizeObserver(()=>{ scroll.measure();engine.resize();wake(); });
    resize.observe(stage);
    engine.resize();
    function gotoHash(hash:string,behavior:ScrollBehavior){
      const scene=scenes.find(item=>hash==="#"+item.id);
      if(!scene) return false;
      scroll.go(scene.start + (scene.end-scene.start)*.23,behavior);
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
    },options);
    stage.addEventListener("pointerleave",()=>{targetX=0;targetY=0;},options);
    document.addEventListener("visibilitychange",wake,options);
    canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();useSoftware=true;setup();},options);
    wake();
    hashChange();
    cleanup=()=>{
      cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect();
      events.abort(); engine.dispose();
      container.classList.remove("animated-journey");
      for(const element of stage.querySelectorAll<HTMLElement>(".journey-copy,.journey-word")){
        element.hidden=false; element.inert=false; element.style.removeProperty("opacity");element.style.removeProperty("transform");
      }
      cleanup=()=>{};
    };
  }
  setup();
  for(const query of [phone,reduce]) query.addEventListener("change",setup,{signal:listeners.signal});
  return ()=>{listeners.abort();cleanup();};
}
