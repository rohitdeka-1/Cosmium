// Keep the existing workspace and account routes independent of the landing assets.
if (location.pathname !== '/') {
  document.querySelector('#cosmos').remove();
  import('./src/main.tsx');
} else {
  import('./styles.css').then(start);
}

async function loadPricing() {
  const section=document.querySelector('.landing-pricing');
  const status=section.querySelector('.plan-status');
  let plans;
  try {
    const base=import.meta.env.VITE_API_BASE_URL || '/api/v1';
    const response=await fetch(base+'/credits/plans',{signal:AbortSignal.timeout(5000)});
    if(!response.ok) throw Error('Unavailable');
    const payload=await response.json();
    if(!Array.isArray(payload.data)) throw Error('Invalid catalogue');
    plans=payload.data;
    status.textContent=plans.length?'':'No plans are available right now.';
  } catch {
    if(!import.meta.env.DEV){
      status.textContent='Pricing is temporarily unavailable.';
      return;
    }
    // The standalone development preview can run without the billing API.
    status.textContent='Preview prices from the default plan catalogue.';
    plans=[
      ['Free',0,200,'one time'],['Learner',149,500,'per month'],
      ['Scholar',299,1200,'per month'],['Master',599,2600,'per month']
    ].map(([name,priceInr,creditsAllowance,periodLabel])=>({
      name,priceInr,creditsAllowance,periodLabel,tier:name.toUpperCase(),isFeatured:name==='Scholar'
    }));
  }
  for(const plan of plans){
    const card=document.createElement('article');
    if(plan.isFeatured)card.className='featured-plan';
    const name=document.createElement('h3');
    name.textContent=plan.name;
    const price=document.createElement('strong');
    price.textContent='₹'+plan.priceInr.toLocaleString('en-IN');
    const allowance=document.createElement('p');
    allowance.textContent=plan.creditsAllowance.toLocaleString('en-IN')+' credits '+plan.periodLabel;
    const link=document.createElement('a');
    link.href=plan.tier==='FREE'?'/workspace':'/pricing';
    link.textContent=plan.tier==='FREE'?'Start learning ↗':'View '+plan.name+' plan ↗';
    card.append(name,price,allowance,link);
    section.querySelector('.plan-grid').append(card);
  }
}

async function start() {
  void loadPricing();
  const root = document.querySelector('#cosmos');
  root.hidden = false;
  const code=document.querySelector('#lab-content');
  const greeting='Hello, Cosmium';
  const views={
    source:['signal.py',code.textContent],
    hint:['mentor', 'range(3) starts at zero.\nWhat will orbit + 1 print on each pass?'],
    output:['output',[1,2,3].map(i=>i+' '+greeting).join('\n')]
  };
  const controls=document.querySelectorAll('.lab-controls button');
  controls.forEach(button=>button.addEventListener('click',()=>{
    const [file,content]=views[button.dataset.view];
    document.querySelector('#lab-file').textContent=file;
    code.textContent=content;
    controls.forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
  }));
  const {startHeroGlass}=await import('./hero-glass.js');
  const heroGlass=startHeroGlass(root.querySelector('.hero-weather'));
  const stage = document.querySelector('.stage');
  const scenes = [...document.querySelectorAll('.scene')];
  const rail = document.querySelector('.rail');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 767px)');
  const chart = document.querySelector('.chart');
  const nodes = [[11,58],[27,23],[43,49],[57,76],[72,35],[88,56]];
  chart.querySelectorAll('span').forEach((node,i)=>{
    node.style.left = nodes[i][0]+'%';
    node.style.top = nodes[i][1]+'%';
  });
  const aliases = { '#about':'#home', '#how-it-works':'#learn', '#workspace':'#run' };
  const hash = aliases[location.hash] || location.hash;
  function reveal() {
    root.classList.add('ready');
    setTimeout(()=>document.querySelector('.loader')?.remove(),700);
  }
  function fallback() {
    root.classList.add('static');
    import('./space.js').then(({staticParticles})=>staticParticles(nodes));
    reveal();
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }
  reduced.addEventListener('change',()=>location.reload());
  if (reduced.matches || !document.querySelector('#space').getContext('webgl2',{alpha:true,antialias:true})) return fallback();

  let modules;
  try {
    const cdn = 'https://cdn.jsdelivr.net/npm/';
    const load = path => import(/* @vite-ignore */ cdn+path);
    modules = await Promise.race([
      Promise.all([load('gsap@3.12.5/index.js'), load('gsap@3.12.5/ScrollTrigger.js'),
        load('lenis@1.1.20/+esm'), load('three@0.170.0/build/three.module.js'),
        import('./space.js')]),
      new Promise((_,reject)=>setTimeout(()=>reject(Error('Loading timed out')),9000))
    ]);
  } catch (error) {
    console.warn('Using static journey',error);
    return fallback();
  }
  const [{gsap},{ScrollTrigger},{default:Lenis},THREE,{createSpace}] = modules;
  let space;
  try { space = createSpace(THREE,stage,nodes,mobile); }
  catch (error) { console.warn('WebGL unavailable', error); return fallback(); }
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('cinematic');
  const lenis = new Lenis({lerp:.105,smoothWheel:true});
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.lagSmoothing(0);
  // Master clock in percentage points. Stops sit inside each readable hold.
  const edges = [0,15,32,48,65,85,100];
  const stops = [0,25,41,57,78,100];
  const state = {progress:0};
  const dots = scenes.map((scene,i)=>{
    const dot = document.createElement('a');
    dot.href = '#'+scene.id;
    dot.textContent = String(i+1).padStart(2,'0');
    dot.setAttribute('aria-label',scene.querySelector('h1,h2').innerText.replace(/\s+/g,' '));
    rail.append(dot);
    return dot;
  });
  const tl = gsap.timeline({paused:true});
  tl.to(state,{progress:100,duration:100,ease:'none'},0);
  scenes.forEach((scene,i)=>{
    const title = scene.querySelector('h1,h2');
    title.setAttribute('aria-label',title.innerText.replace(/\s+/g,' '));
    const walker = document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const text of texts) {
      text.replaceWith(...text.data.split(/(\s+)/).map(word=>{
        if (!word.trim()) return word;
        const span = document.createElement('span');
        span.className='word';
        span.textContent=word;
        return span;
      }));
    }
    const parts = scene.querySelectorAll('.copy > small,.word,.copy > p,.actions,.counter,.copy > .pill,.glass');
    gsap.set(scene,{autoAlpha:i ? 0 : 1});
    if (i) {
      tl.to(scene,{autoAlpha:1,duration:2},edges[i]);
      tl.fromTo(parts,{opacity:0,y:40},{opacity:1,y:0,duration:2.6,stagger:.19,ease:'power2.out'},edges[i]);
    }
    if (i<5) tl.to(scene,{autoAlpha:0,y:-40,duration:3,ease:'power1.in'},edges[i+1]-3);
  });
  tl.to('.outline',{opacity:0,duration:9},4)
    .to('.scroll-hint',{autoAlpha:0,duration:1.5},0)
    .from('.chart span',{opacity:0,duration:1.5,stagger:1.7},66)
    .fromTo('.counter b',{textContent:0},{textContent:12,snap:{textContent:1},duration:10,ease:'none'},66);

  let active = -1;
  function update() {
    const index = edges.slice(1).filter(v=>v<=state.progress).length;
    const current = Math.min(index,5);
    if (current===active) return;
    active=current;
    heroGlass?.setActive(current===0);
    scenes.forEach((s,i)=>{
      s.inert=i!==active;
      if(i===active) dots[i].setAttribute('aria-current','step');
      else dots[i].removeAttribute('aria-current');
    });
  }
  tl.eventCallback('onUpdate',update);
  update();
  const trigger = ScrollTrigger.create({trigger:stage,pin:true,start:'top top',
    end:()=>'+='+stage.clientHeight*6,animation:tl,scrub:true,invalidateOnRefresh:false});
  function jump(id,immediate=false) {
    const i = scenes.findIndex(s=>'#'+s.id===id);
    if (i<0) return;
    lenis.scrollTo(trigger.start+(trigger.end-trigger.start)*stops[i]/100,{immediate,duration:1.25});
  }
  root.querySelectorAll('a[href^="#"]').forEach(link=>{
    const target=link.getAttribute('href');
    if (!scenes.some(s=>'#'+s.id===target)) return;
    link.addEventListener('click',event=>{
      event.preventDefault();
      history.pushState(null,'',target);
      jump(target);
    });
  });
  window.addEventListener('hashchange',()=>jump(location.hash));
  const hints = [...document.querySelectorAll('.hints .glass')];
  window.addEventListener('pointermove',event=>{
    if (event.pointerType!=='mouse') return;
    const x=2*event.clientX/innerWidth-1, y=2*event.clientY/innerHeight-1;
    space.pointer(x,y);
    hints.forEach((hint,i)=>hint.style.translate=x*(i+1)*5+'px '+y*(i+1)*4+'px');
  });
  let visible=true;
  new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(stage);
  gsap.ticker.add((time,delta)=>{
    if(document.hidden) return;
    lenis.raf(time*1000);
    if(visible) space.render(state.progress,Math.min(delta,50)/1000);
  });
  new ResizeObserver(()=>space.resize()).observe(stage);
  ScrollTrigger.refresh();
  space.resize();
  if(hash==='#pricing') lenis.scrollTo(hash,{immediate:true});
  else jump(hash,true);
  space.render(state.progress,0);
  reveal();
}
