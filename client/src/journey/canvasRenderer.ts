import { palette, type Library } from "./formations";
import { ease } from "./scenes";
import type { Engine, Frame } from "./renderer";

export function softwareRenderer(canvas:HTMLCanvasElement,lib:Library,mobile:boolean):Engine|null{
 const ctx=canvas.getContext("2d");
 if(!ctx)return null;
 const count=lib.clouds.orb.positions.length/3,stride=Math.ceil(count/(mobile?1400:2700));
 const swatches=Array.from({length:32},(_,i)=>palette[Math.min(6,Math.floor(i/5))]);
 const irisSwatches=Array.from({length:32},(_,i)=>`rgb(${62+i*4} ${116+i*4} 255)`);
 let w=1,h=1;
 return {dispose(){},resize(width,height,dpr){w=width;h=height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);},
 draw(f){
   ctx.clearRect(0,0,w,h);
   const a=lib.clouds[f.from],b=lib.clouds[f.to];
   for(let base=0;base<count;base+=stride){
     // Vary the offset: a fixed stride can pick just one arm of the five-arm spiral.
     const i=Math.min(count-1,base+Math.floor(((base*.618034)%1)*stride));
     const j=i*3,seed=i*.618034%1,k=ease((f.mix-.14*seed)/.86);
     const arc=Math.sin(k*Math.PI)*.28,angle=seed*6.283+f.p*12;
     const z=a.positions[j+2]+(b.positions[j+2]-a.positions[j+2])*k,scale=f.scale/(1-z*.065);
     let x=f.cx+(a.positions[j]+(b.positions[j]-a.positions[j])*k+arc*Math.cos(angle)+z*f.tiltX)*scale;
     let y=f.cy-(a.positions[j+1]+(b.positions[j+1]-a.positions[j+1])*k+arc*Math.sin(angle)+z*f.tiltY)*scale;
     x+=scale*(f.intro*.72*Math.cos(seed*61)+.006*Math.sin(i+f.idle*.38));
     y+=scale*(f.intro*.72*Math.sin(seed*43)+.006*Math.cos(seed*44+f.idle*.30));
     if(i%12===0)y+=scale*f.guide*.055*Math.sin(i*.7+f.idle*1.8);
     if(f.repel){const dx=x-f.cursorX,dy=y-f.cursorY,d=Math.hypot(dx,dy);const push=25*Math.max(0,1-d/110)/Math.max(1,d);x+=dx*push;y+=dy*push;}
     const lum=a.colors[j+1]+(b.colors[j+1]-a.colors[j+1])*k;
     const level=Math.min(31,Math.round(lum*31));
     const iris=f.from==="orb" && seed>=f.mix || f.to==="orb" && seed<f.mix;
     ctx.fillStyle=iris?(i%13===9?"#fbe375":irisSwatches[level]):swatches[level];
     ctx.globalAlpha=f.alpha*(.6+.4*seed);
     ctx.fillRect(x,y,1.5+seed*1.5,1.5+seed*1.5);
   }
   ctx.globalAlpha=1;
 }};
}

// Draw the solid object underneath its sampled surface with the same camera framing.
export function solidRenderer(canvas:HTMLCanvasElement,lib:Library){
 const ctx=canvas.getContext("2d")!;
 let w=1,h=1;
 function model(name:string,f:Frame,offset=0,size=1){
   for(const t of lib.meshes[name]){
     ctx.beginPath();
     for(let k=0;k<9;k+=3){
       const z=t[k+2]*size/1000,s=f.scale/(1-z*.065);
       const x=f.cx+(offset+t[k]*size/1000+z*f.tiltX)*s,y=f.cy-(t[k+1]*size/1000+z*f.tiltY)*s;
       if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
     }
     ctx.closePath();ctx.fillStyle=palette[t[9]];ctx.fill();
   }
 }
 return {resize(width:number,height:number,dpr:number){
   w=width;h=height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 },draw(f:Frame,opacity:number,local:number){
   ctx.clearRect(0,0,w,h);ctx.globalAlpha=opacity;
   if(opacity<.005)return;
   if(f.from==="pair"){model("keycap",f,-1.72,.68);model("monitor",f,1.72,.68);}
   else if(f.from==="learner" || f.from==="bust"){
     const img=lib.images[f.from],height=f.scale*(f.from==="bust"?2.28:2.32),width=height*img.width/img.height;
     ctx.drawImage(img,f.cx-width/2,f.cy-height/2,width,height);
   } else if(lib.meshes[f.from]) model(f.from,f);
   else if(f.from==="orb"){
     const rad=f.scale*1.18;
     const glow=ctx.createRadialGradient(f.cx-rad*.4,f.cy-rad*.5,0,f.cx,f.cy,rad);
     glow.addColorStop(0,"#edeeff");glow.addColorStop(.66,"#d2d7f4");glow.addColorStop(1,"#aab9f6");
     ctx.fillStyle=glow;ctx.beginPath();ctx.arc(f.cx,f.cy,rad,0,Math.PI*2);ctx.fill();
   } else if(f.from==="path"){
     const t=ease((local-.24)/.48);
     ctx.strokeStyle="#aab9f6";ctx.lineWidth=Math.max(4,f.scale*.065);ctx.lineCap="round";ctx.beginPath();
     for(let i=0;i<=100;i++){const q=i/100*t,x=f.cx+1.06*Math.sin(q*7.414-.8)*f.scale,y=f.cy-(1.12-2.26*q+.21*Math.sin(q*Math.PI*4))*f.scale;
       if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
     ctx.stroke();
     const bx=f.cx+1.06*Math.sin(t*7.414-.8)*f.scale;
     const by=f.cy-(1.12-2.26*t+.21*Math.sin(t*Math.PI*4))*f.scale;
     const icon=f.scale*.48;
     ctx.drawImage(lib.images.book,bx-icon*.5,by-icon*.9,icon,icon);
     for(let j=0;j<4;j++){
       const q=j/3;if(t+.02<q)break;
       const x=f.cx+1.06*Math.sin(q*7.414-.8)*f.scale,y=f.cy-(1.12-2.26*q+.21*Math.sin(q*Math.PI*4))*f.scale;
       ctx.fillStyle="#fbe375";ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fill();ctx.fillStyle="#020c3c";ctx.textAlign="center";ctx.font="bold 11px monospace";ctx.fillText("0"+(j+1),x,y+4);
     }
   }
   ctx.globalAlpha=1;
 }};
}
