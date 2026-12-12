import type { Frame } from "./renderer";

const tau=2*Math.PI;
type Star=[number,number];
// Small, deliberately connected asterisms leave the centre open for each formation.
const charts:Star[][]=[
  [[-1.78,-.88],[-1.46,-1.13],[-1.21,-.98],[-1.08,-1.39],[-.73,-1.54]],
  [[.64,-1.48],[.91,-1.68],[1.34,-1.48],[1.53,-1.12],[1.16,-1.18],[1.34,-1.48]],
  [[1.21,.83],[1.55,.73],[1.73,1.06],[1.47,1.32],[1.18,1.21]],
  [[-1.64,.55],[-1.47,.88],[-1.12,1.05],[-.94,1.44]],
];
export function constellationChart(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  let width=0,height=0;
  return {
    resize(w:number,h:number,dpr:number){
      width=w;height=h;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    },
    draw(f:Frame){
      ctx.clearRect(0,0,width,height);
      const radius=Math.min(width*.235,height*.235);
      const angle=f.p*.85+.024*Math.sin(f.idle*.18);
      ctx.save();
      ctx.translate(f.cx+f.tiltX*radius*.35,f.cy+f.tiltY*radius*.35);
      ctx.rotate(angle);
      for(const [index,chart] of charts.entries()){
        ctx.beginPath();
        chart.forEach(([x,y],i)=>i?ctx.lineTo(x*radius,y*radius):ctx.moveTo(x*radius,y*radius));
        ctx.strokeStyle="rgba(143,190,255,.39)";ctx.lineWidth=.8;ctx.stroke();
        for(const [i,[x,y]] of chart.entries()){
          const light=.65+.35*Math.sin(f.idle*.7+i+index);
          ctx.fillStyle=i===0?"#ffdc87":`rgba(192,228,255,${light})`;
          ctx.beginPath();ctx.arc(x*radius,y*radius,i===0?2.5:1.7,0,tau);ctx.fill();
        }
      }
      ctx.rotate(-angle);
      for(let i=0;i<72;i++){
        const theta=i*tau/72+f.p*.45;
        const major=i%6===0;
        const r=radius*(major?1.025:1.045);
        ctx.beginPath();ctx.moveTo(r*Math.cos(theta),r*Math.sin(theta));
        ctx.lineTo(radius*1.065*Math.cos(theta),radius*1.065*Math.sin(theta));
        ctx.strokeStyle=major?"#93dbf0aa":"#8aabdf55";ctx.lineWidth=major?1.4:.8;ctx.stroke();
      }
      for(let i=0;i<3;i++){
        const theta=f.idle*.095+f.p*2.8+i*tau/3;
        ctx.beginPath();ctx.arc(0,0,radius*1.10,theta,theta+.68);
        ctx.strokeStyle=i===0?"#fbe375aa":"#6cd9f6aa";ctx.lineWidth=2;ctx.stroke();
      }
      ctx.restore();
    }
  };
}
