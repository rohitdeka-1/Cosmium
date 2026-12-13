// Two transparent layers of stippled grasses frame the hero. Paint once per resize;
// a small CSS transform supplies the breeze without repainting individual grains.
export function plantMeadow(hero) {
  const field=document.createElement('div');
  field.className='meadow';
  field.setAttribute('aria-hidden','true');
  const layers=[document.createElement('canvas'),document.createElement('canvas')];
  field.append(...layers);
  hero.prepend(field);
  function paint(){
    const w=field.clientWidth,h=field.clientHeight;
    if(!w || !h)return;
    const ratio=Math.min(devicePixelRatio,1.5);
    layers.forEach((canvas,layer)=>{
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      ctx.scale(ratio,ratio);
      let seed=431+layer*221;
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const count=Math.max(32,Math.floor(w/14));
      for(let i=0;i<count;i++){
        const x=random()*w;
        const edge=Math.pow(Math.abs(2*x/w-1),1.35);
        const height=h*(.09+.81*edge)*(.35+random()*.65)*(layer?1:.78);
        const lean=(random()-.45)*height*.47;
        const stem= t=>[x+lean*t*t,h-height*t];
        ctx.fillStyle=layer?'#92a58a':'#617e73';
        for(let j=0;j<height;j+=1.5){
          const [px,py]=stem(j/height);
          ctx.globalAlpha=.32+random()*.35;
          ctx.fillRect(px,py,.85+random()*.55,1.1);
        }
        const flower=i%3===0;
        ctx.fillStyle=flower?(layer?'#e4d7ae':'#baa980'):'#99ab84';
        for(let k=0;k<55;k++){
          const t=random(), [px,py]=stem(.70+.30*t);
          const spread=height*(flower?.077:.045)*Math.sin(t*Math.PI);
          const dx=(random()-.5)*2*spread;
          ctx.globalAlpha=.22+random()*.68;
          ctx.fillRect(px+dx,py-Math.abs(dx)*.7,1+random()*1.3,1.1+random());
        }
      }
    });
  }
  new ResizeObserver(paint).observe(field);
  paint();
}
