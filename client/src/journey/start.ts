import { softwareRenderer, solidRenderer } from "./canvasRenderer";
import { gpuRenderer, type Frame } from "./renderer";
import { loadFormations, pathPoint } from "./formations";
import { scenes, keyframes, ease, clamp, practicePosition, steps } from "./scenes";
import { journeyScroll } from "./scroll";
import { sceneText } from "./text";

export function startJourney(container: HTMLElement) {
  const stage=container.querySelector<HTMLElement>(".journey-stage")!;
  const mount=stage.querySelector<HTMLElement>(".journey-art")!;
  let canvas=document.createElement("canvas");
  const solidCanvas=document.createElement("canvas");
  let generation=0;
  let useSoftware=false;
  const phone=matchMedia("(max-width: 767px)");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const listeners=new AbortController();
  let cleanup=()=>{};
  async function setup(){
    const version=++generation;
    container.classList.remove("loading-journey");
    cleanup();
    if(reduce.matches) return;
    // A canvas that has acquired WebGL cannot acquire a 2D context.
    function freshCanvas() {
      const replacement=canvas.cloneNode(false) as HTMLCanvasElement;
      canvas.replaceWith(replacement);
      canvas=replacement;
    }
    container.classList.add("loading-journey");
    let lib;
    try {lib=await loadFormations(phone.matches?6000:20000);}
    catch {if(version===generation)container.classList.remove("loading-journey");return;}
    if(version!==generation)return;
    container.classList.remove("loading-journey");
    mount.replaceChildren(solidCanvas,canvas);
    const solid=solidRenderer(solidCanvas,lib);
    freshCanvas();
    let engine=useSoftware ? null : gpuRenderer(canvas,lib);
    const software=!engine;
    if(!engine){
      freshCanvas();
      engine=softwareRenderer(canvas,lib,phone.matches);
    }
    if(!engine) return;
    container.classList.add("animated-journey");
    const scroll=journeyScroll(container,stage);
    const updateText=sceneText(stage);
    const state={progress:scroll.read(),x:0,y:0};
    let velocity=0, lastTextProgress=-1;
    let targetX=0,targetY=0,frame=0,previous=0,visible=true;
    const f:Frame={from:"orb",to:"orb",mix:0,p:0,cx:0,cy:0,scale:1,tiltX:0,tiltY:0,cursorX:-999,cursorY:-999,repel:0,alpha:1,idle:0,guide:0,intro:0};
    let width=1,height=1,cursor=false,lastPaint=0;
    function resizeCanvas(){
      width=stage.clientWidth;height=stage.clientHeight;
      const dpr=Math.min(devicePixelRatio,phone.matches?1.5:2);
      engine!.resize(width,height,dpr);solid.resize(width,height,dpr);
    }
    const objectHeight=[.53,.53,.53,.53,.53,.68,.5];
    const events=new AbortController(), options={signal:events.signal};
    const checkpoints=stage.querySelector<HTMLElement>(".path-checkpoints")!;
    const nodes=[...checkpoints.querySelectorAll("button")];
    const practice=scenes.find(scene=>scene.id==="how-it-works")!;
    nodes.forEach((node,i)=>node.addEventListener("click",()=>{
      const local=.14+.74*(i+.35)/steps.length;
      scroll.go(practice.start+(practice.end-practice.start)*local);
    },options));
    function draw(time:number){
      frame=0;
      if(document.hidden || !visible) return;
      const dt=previous?Math.min(.05,(time-previous)/1000):1/60;
      previous=time;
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
      const next=scenes[Math.min(index+1,scenes.length-1)];
      const after=keyframes.findIndex(k=>k.at>progress);
      const ki=after<0?keyframes.length-1:Math.max(0,after-1);
      const a=keyframes[ki],b=keyframes[Math.min(ki+1,keyframes.length-1)];
      const part=clamp((progress-a.at)/((b.at>a.at?b.at:1)-a.at));
      const blend=ease((local-.58)/.42);
      const camera=scene.camera,up=next.camera;
      const hold=a.shape==="path"?.91:.52;
      f.from=a.shape;f.to=b.shape;f.mix=a===b?0:ease((part-hold)/(1-hold));f.p=progress;
      f.cx=width*(phone.matches?.5:.5+.76*(camera[0]+(up[0]-camera[0])*blend));
      const centerY=objectHeight[index]+(objectHeight[Math.min(index+1,scenes.length-1)]-objectHeight[index])*blend;
      f.cy=height*(phone.matches?.35:centerY)-(camera[1]+(up[1]-camera[1])*blend)*height;
      const wide=scene.id==="growth" || scene.id==="launch";
      f.scale=Math.min(height*(phone.matches?.135:.245),width*(phone.matches?.23:wide?.19:.17))*(camera[2]+(up[2]-camera[2])*blend);
      state.x+=(targetX-state.x)*follow;state.y+=(targetY-state.y)*follow;
      f.tiltX=state.x;f.tiltY=state.y;f.repel=cursor && index===0?1:0;
      const crisp=(a.shape==="ring"?0:index===0?ease(local/.21):ease(part/.13))*(1-ease((part-hold+.03)/.15));
      f.alpha=1-crisp*(a.shape==="path"?.4:.76);
      stage.style.setProperty("--cobalt-wash",String(scene.backdrop+(next.backdrop-scene.backdrop)*blend));
      f.idle+=dt;
      f.guide=index===3?1-f.mix:0;
      f.intro=index===0?1-ease(local/.24):0;
      f.tiltX+=.12*Math.sin(progress*Math.PI*4);
      if(progress!==lastTextProgress || cursor || Math.abs(state.x-targetX)>.00001)solid.draw(f,crisp,local);
      // Distant dust needs fewer repaints in software while the scroll is at rest.
      if(!software || progress!==lastTextProgress || cursor || time-lastPaint>=100){
        engine!.draw(f);
        lastPaint=time;
      }
      if(progress!==lastTextProgress){
        checkpoints.hidden=a.shape!=="path" || f.mix>.01;
        if(!checkpoints.hidden){
          const active=Math.round(practicePosition(local));
          nodes.forEach((node,i)=>{
            const [x,y]=pathPoint(i/(steps.length-1));
            node.style.left=(f.cx+x*f.scale)+"px";
            node.style.top=(f.cy-y*f.scale)+"px";
            if(i===active)node.setAttribute("aria-current","step");
            else node.removeAttribute("aria-current");
          });
        }
        updateText(index,local);
        lastTextProgress=progress;
      }
      frame=requestAnimationFrame(draw);
    }
    function wake(){
      cancelAnimationFrame(frame); previous=0;
      if(visible && !document.hidden) frame=requestAnimationFrame(draw);
    }
    function schedule(){if(!frame && visible && !document.hidden)frame=requestAnimationFrame(draw);}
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
      f.cursorX=event.clientX;f.cursorY=event.clientY-stage.getBoundingClientRect().top;cursor=true;
      const max=Math.PI/90;
      targetX=(2*event.clientX/window.innerWidth-1)*max;
      targetY=(2*event.clientY/window.innerHeight-1)*max;
      schedule();
    },options);
    stage.addEventListener("pointerleave",()=>{cursor=false;targetX=0;targetY=0;schedule();},options);
    document.addEventListener("visibilitychange",wake,options);
    canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();useSoftware=true;setup();},options);
    wake();
    hashChange();
    cleanup=()=>{
      cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect();
      checkpoints.hidden=true;
      events.abort(); engine.dispose();mount.replaceChildren();
      container.classList.remove("animated-journey");
      for(const element of stage.querySelectorAll<HTMLElement>(".journey-copy,.journey-word")){
        element.hidden=false; element.inert=false; element.removeAttribute("style");
      }
      cleanup=()=>{};
    };
  }
  setup();
  for(const query of [phone,reduce]) query.addEventListener("change",setup,{signal:listeners.signal});
  return ()=>{generation++;listeners.abort();cleanup();container.classList.remove("loading-journey");};
}
