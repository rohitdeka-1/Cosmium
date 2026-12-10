import { buildFormations, edges, stars } from "./formations";
import { ease, scenes } from "./scenes";

// Canvas 2D also works on machines with disabled or unstable GPU acceleration.
export function canvasRenderer(canvas: HTMLCanvasElement, mobile: boolean) {
  const ctx=canvas.getContext("2d");
  if (!ctx) return null;
  const count=mobile?1000:1800;
  const shapes=buildFormations(count);
  const colors=["#617dfd","#8ea5ff","#cdd7ff","#ffe478"];
  let width=1,height=1;
  function resize() {
    width=Math.max(1,canvas.clientWidth);
    height=Math.max(1,canvas.clientHeight);
    const ratio=Math.min(devicePixelRatio,1.5);
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx!.setTransform(ratio,0,0,ratio,0,0);
  }
  return {resize,dispose:()=>{},draw(index:number,ch:number,progress:number,px:number,py:number,time:number) {
    const current=scenes[index],next=scenes[Math.min(index+1,scenes.length-1)];
    const from=shapes[current.formation],to=shapes[next.formation];
    const mix=ease((ch-.30)/.70);
    const aspect=width/height;
    const scale=Math.min(2.45,aspect*(mobile?2.65:1.28))*height*.5;
    const zoom=current.eye[2]+(next.eye[2]-current.eye[2])*ease(ch);
    const centerX=width*(mobile?.5:.69),centerY=height*(mobile?.355:.51);
    const orbit=time*.30+progress*24, ring=progress*9;
    ctx.clearRect(0,0,width,height);
    if(current.formation==="constellation"){
      ctx.strokeStyle="#acbaff";
      edges.forEach(([a,b],i)=>{
        ctx.globalAlpha=ease((ch*3.4-i/edges.length)*5)*(1-mix)*.7;
        ctx.beginPath();
        for(const [j,node] of [stars[a],stars[b]].entries()){
          const f=scale/(zoom-node[2]);
          const x=centerX+(node[0]+px*node[2])*f,y=centerY-(node[1]+py*node[2])*f;
          if(j===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        }
        ctx.stroke();
      });
    }
    const orbitWeight=(current.formation==="orbit"?1-mix:0)+(next.formation==="orbit"?mix:0);
    const ringWeight=(current.formation==="ring"?1-mix:0)+(next.formation==="ring"?mix:0);
    const orbitCos=Math.cos(orbit),orbitSin=Math.sin(orbit);
    const ringCos=Math.cos(ring),ringSin=Math.sin(ring);
    for(let i=0;i<count;i++){
      const k=i*3;
      let x=from[k]+(to[k]-from[k])*mix;
      let y=from[k+1]+(to[k+1]-from[k+1])*mix;
      const z=from[k+2]+(to[k+2]-from[k+2])*mix;
      if(orbitWeight && i%4===0){
        const turn=x*orbitCos-z*orbitSin;
        y+=((x*orbitSin+z*orbitCos)*.36-turn*.24)*orbitWeight;
        x+=(turn-x)*orbitWeight;
      }
      if(ringWeight){
        const turn=x*ringCos-z*ringSin;
        y+=((x*ringSin+z*ringCos)*.52+turn*.18)*ringWeight;
        x+=(turn-x)*ringWeight;
      }
      const f=scale/(zoom-z);
      ctx.fillStyle=colors[i%73===0?3:i%3];
      ctx.globalAlpha=.6+.2*Math.sin(i+time*.4);
      ctx.fillRect(centerX+(x+px*z)*f,centerY-(y+py*z)*f,1.2+i%3*.4,1.2+i%3*.4);
    }
    ctx.globalAlpha=1;
  }};
}
