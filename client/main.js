import { readSession } from './src/api.ts';
// Keep the existing workspace and account routes independent of the landing assets.
if (location.pathname !== '/') {
  document.querySelector('#cosmos').remove();
  import('./src/main.tsx');
} else if (readSession()?.token) {
  location.replace('/workspace' + location.search + location.hash);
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
  const heroWeather = startHeroGlass(root.querySelector('.hero-weather'));
  const rail = root.querySelector('.rail');
  const steps = [...root.querySelectorAll('.story-step')];
  const editor = root.querySelector('.story-layout > .story-editor');
  const story = root.querySelector('.learning-story');
  const journey = root.querySelector('.sky-journey');
  const hero = journey.querySelector('.stage');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width:800px), (max-height:600px)');
  const night = journey.querySelector('.sky-night');
  // A fixed field keeps stars in the same place when retracing the story.
  for (let index = 0; index < 80; index++) {
    const star = document.createElement('i');
    star.style.left = ((index * 61.8034) % 100) + '%';
    star.style.top = ((index * index * 1.732 + index * 23) % 94) + '%';
    star.style.opacity = String(.35 + index % 6 / 10);
    night.append(star);
  }
  const tilt = matchMedia('(min-width:801px) and (hover:hover) and (prefers-reduced-motion:no-preference)');
  editor.addEventListener('pointermove', event => {
    if (!tilt.matches || event.pointerType !== 'mouse') return;
    const rect = editor.getBoundingClientRect();
    const angle = value => Math.max(-3, Math.min(3, value * 6 - 3));
    editor.style.setProperty('--pitch', -angle((event.clientY - rect.top) / rect.height) + 'deg');
    editor.style.setProperty('--yaw', angle((event.clientX - rect.left) / rect.width) + 'deg');
  });
  editor.addEventListener('pointerleave', () => {
    editor.style.removeProperty('--pitch');
    editor.style.removeProperty('--yaw');
  });
  function showState(windowElement, state) {
    windowElement.querySelector('.hint-source').inert = state !== 'guide';
    windowElement.dataset.state = state;
    windowElement.querySelector('.demo-guide').inert = state !== 'guide';
    windowElement.querySelector('.demo-practice').inert = state !== 'practice';
    windowElement.querySelector('.demo-console > div').inert = state === 'learn' || state === 'idle';
  }
  for (const step of steps) {
    const snapshot = editor.cloneNode(true);
    snapshot.classList.add('demo-static');
    showState(snapshot, step.id);
    step.append(snapshot);
  }
  for (const [index, target] of ['home', ...steps.map(step => step.id), 'start'].entries()) {
    const dot = document.createElement('a');
    dot.href = '#' + target;
    dot.textContent = String(index + 1).padStart(2, '0');
    dot.setAttribute('aria-label', ['Home', 'Write', 'Run', 'Guide', 'Practice', 'Start learning'][index]);
    if (!index) dot.setAttribute('aria-current', 'step');
    rail.append(dot);
  }

  function ramp(value, start, end) {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return t * t * (3 - 2 * t);
  }

  let lastProgress = -1;
  let heroActive = true;
  let frame = 0;
  function syncStep() {
    frame = 0;
    const midpoint = innerHeight / 2;
    const active = Math.max(0, steps.findLastIndex(step => step.getBoundingClientRect().top <= midpoint));
    const heroRect = hero.getBoundingClientRect();
    const progress = Math.min(1.5, Math.max(0, -heroRect.top / heroRect.height));
    const mobile = compact.matches;
    const enter = ramp(progress, mobile ? .66 : .48, mobile ? .88 : .94);
    if (progress !== lastProgress) {
      lastProgress = progress;
      heroWeather?.setRefraction(1 - ramp(progress, 0, .16));
      const skyFade = ramp(progress, mobile ? .32 : .16, mobile ? .74 : .66);
      const exit = ramp(progress, 0, mobile ? .27 : .43);
      journey.style.setProperty('--hero-alpha', 1 - skyFade);
      journey.style.setProperty('--copy-alpha', 1 - exit);
      journey.style.setProperty('--copy-lift', (-64 * exit) + 'px');
      const pass = Math.min(progress / .66, 1);
      journey.style.setProperty('--near-alpha', .84 * ramp(progress,.08,.28) * (1-ramp(progress,.34,.60)));
      journey.style.setProperty('--far-alpha', .64 * ramp(progress,.04,.24) * (1-ramp(progress,.36,.62)));
      journey.style.setProperty('--near-rise', (34 - 90 * pass) + 'vh');
      journey.style.setProperty('--far-rise', (27 - 53 * pass) + 'vh');
      journey.style.setProperty('--entry-alpha', enter);
      journey.style.setProperty('--entry-left', (-48 * (1-enter)) + 'px');
      journey.style.setProperty('--editor-rise', (88 * (1-enter)) + 'px');
      journey.style.setProperty('--editor-angle', (8 * (1-enter)) + 'deg');
      root.style.setProperty('--nav-blend', ramp(progress, 0, .15));
      if (heroActive !== (skyFade < 1)) {
        heroActive = skyFade < 1;
        heroWeather?.setActive(heroActive);
      }
    }
    const pinTop = (heroRect.height - editor.offsetHeight) / 2;
    const settled = enter === 1 && (mobile || steps[0].getBoundingClientRect().top <= pinTop + 1);
    const state = settled ? steps[active].id : 'idle';
    if (editor.dataset.state !== state) {
      showState(editor, state);
      journey.dataset.sky = state;
    }
    steps.forEach((step, index) => step.classList.toggle('in-view', index === active));
  }
  function scheduleStep() {
    if (!frame) frame = requestAnimationFrame(syncStep);
  }
  addEventListener('scroll', scheduleStep, {passive:true});
  addEventListener('resize', () => { lastProgress = -1; scheduleStep(); });
  journey.querySelector('.hero .ghost[href="#learn"]').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== '#learn') history.pushState(null, '', '#learn');
    steps[0].scrollIntoView({behavior:reduced.matches ? 'instant' : 'smooth'});
  });
  const aliases = {'#about':'home', '#how-it-works':'learn', '#workspace':'run'};
  function restoreAnchor() {
    const id = aliases[location.hash] || location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }
  addEventListener('hashchange', () => {
    if (aliases[location.hash]) restoreAnchor();
  });
  root.classList.add('ready');
  setTimeout(() => root.querySelector('.loader')?.remove(), 700);
  restoreAnchor();
  syncStep();
}
