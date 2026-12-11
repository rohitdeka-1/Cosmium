import {kitCount,kitPose,pieceColors} from "./buildKit";
import {clamp} from "./scenes";

type Point=[number,number,number];
type Face={points:Point[];depth:number;color:string;detail?:()=>void};
function blendTint(from:string,to:string,mix:number){
  return "#"+[1,3,5].map(offset=>{
    const a=parseInt(from.slice(offset,offset+2),16),b=parseInt(to.slice(offset,offset+2),16);
    return Math.round(a+(b-a)*mix).toString(16).padStart(2,"0");
  }).join("");
}
function tone(hex:string,light:number){
  return "rgb("+[1,3,5].map(i=>Math.round(Math.min(255,parseInt(hex.slice(i,i+2),16)*light))).join(",")+")";
}
export function assemblyRenderer(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  let width=1,height=1;
  return {
    resize(w:number,h:number,dpr:number){
      width=w;height=h;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    },
    draw(scene:number,mix:number,cx:number,cy:number,unit:number,progress:number,tilt:number,idle:number){
      ctx.clearRect(0,0,width,height);
      const faces:Face[]=[];
      const yaw=-.46+Math.sin(progress*12)*.22+tilt, pitch=.37+.09*Math.cos(progress*8);
      const cosYaw=Math.cos(yaw),sinYaw=Math.sin(yaw);
      const cosPitch=Math.cos(pitch),sinPitch=Math.sin(pitch);
      const project=(x:number,y:number,z:number):Point=>{
        const horizontal=x*cosYaw+z*sinYaw,forward=z*cosYaw-x*sinYaw;
        const depth=y*sinPitch+forward*cosPitch,scale=unit*12/(12-depth);
        return [cx+horizontal*scale,cy-(y*cosPitch-forward*sinPitch)*scale,depth];
      };
      const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,"rgba(1,4,17,.48)");shadow.addColorStop(1,"rgba(1,4,17,0)");
      ctx.save();ctx.translate(cx,cy+unit*2.27);ctx.scale(unit*2.6,unit*.29);ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
      for(let i=0;i<kitCount;i++){
        const a=kitPose(scene,i),b=kitPose(Math.min(6,scene+1),i);
        const t=clamp((mix-(i%7)*.018)/.892);
        // Quintic easing brings both speed and acceleration to zero at each end.
        const u=t*t*t*(t*(6*t-15)+10);
        const lerp=(v:number,n:number)=>v+(n-v)*u;
        const w=lerp(a.w,b.w)/2,h=lerp(a.h,b.h)/2,d=lerp(a.d,b.d)/2;
        if(Math.min(w,h,d)<.009)continue;
        const travel=Math.sin(u*Math.PI),roll=lerp(a.roll,b.roll)+travel*.25*Math.sin(i),turn=lerp(a.turn,b.turn)+travel*.35;
        const x=lerp(a.x,b.x)+travel*.48*Math.cos(i),y=lerp(a.y,b.y)+travel*.65+
          (scene===0?(1-u)*.045*Math.sin(idle*.65+i):0),z=lerp(a.z,b.z);
        const cosRoll=Math.cos(roll),sinRoll=Math.sin(roll);
        const cosTurn=Math.cos(turn),sinTurn=Math.sin(turn);
        const point=(p:Point):Point=>{
          const rx=p[0]*cosRoll-p[1]*sinRoll,ry=p[1]*cosRoll+p[0]*sinRoll;
          return project(x+rx*cosTurn+p[2]*sinTurn,y+ry,z+p[2]*cosTurn-rx*sinTurn);
        };
        const mark=t<.5?a.mark:b.mark;
        const baseColor=pieceColors[[0,2,1,0,4,3,2,0,1,4,0,5][i%12]];
        const material=(pose:typeof a,index:number)=>pose.tint ??
          (pose.mark==="ui"?"#11204a":pose.mark==="enter" || (index===3 && i===armPayload)?"#fbe375":baseColor);
        const from=material(a,scene),to=material(b,Math.min(6,scene+1));
        const color=u===0 || from===to?from:u===1?to:blendTint(from,to,u);
        const face=(p:Point[],light:number,detail?:()=>void)=>{
          const area=p.reduce((sum,v,j)=>{const n=p[(j+1)%p.length];return sum+v[0]*n[1]-n[0]*v[1];},0);
          if(area>=0)return;
          faces.push({points:p,depth:p.reduce((s,v)=>s+v[2],0)/p.length,color:tone(color,light),detail});
        };
        const ink=(coords:Point[],color:string,fill=false)=>{
          ctx.beginPath();coords.map(point).forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));
          ctx.fillStyle=ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,unit*.032);ctx.lineJoin=ctx.lineCap="round";if(fill)ctx.fill();else ctx.stroke();
        };
        const label=()=>{
          const line=(pts:number[][],c:string)=>ink(pts.map(([x,z])=>[x*w,h,z*d]),c);
          if(mark==="codeTop"){
            line([[-.27,-.25],[-.53,0],[-.27,.25]],"#edf1ff");line([[.27,-.25],[.53,0],[.27,.25]],"#edf1ff");line([[.13,-.35],[-.12,.35]],"#edf1ff");
          }else if(mark==="enter"){line([[.45,-.42],[.45,.15],[-.4,.15],[-.18,-.25]],"#172249");line([[-.4,.15],[-.18,.54]],"#172249");}
          else if(mark==="stud"||mark==="</>"){
            for(const px of [-.42,.42])ink(Array.from({length:21},(_,j)=>[w*(px+.19*Math.cos(j*Math.PI/10)),h,d*.21*Math.sin(j*Math.PI/10)]),tone(color,.8),true);
          }
        };
        // Octagonal rims catch the studio light along the bevel.
        const bevel=Math.min(.075,h*.35,d*.22,w*.22);
        function ring(hw:number,hd:number,yy:number):Point[]{
          const r=Math.min(hw*.24,hd*.24,.13);
          return [[-hw+r,yy,hd],[hw-r,yy,hd],[hw,yy,hd-r],[hw,yy,-hd+r],[hw-r,yy,-hd],[-hw+r,yy,-hd],[-hw,yy,-hd+r],[-hw,yy,hd-r]];
        }
        const top=ring(w-bevel,d-bevel,h).map(point),rim=ring(w,d,h-bevel).map(point),base=ring(w,d,-h).map(point);
        face(top,1.08,label);
        for(let k=0;k<8;k++){
          const j=(k+1)%8;
          face([rim[k],rim[j],top[j],top[k]],1.16-.04*k);
          face([base[k],base[j],rim[j],rim[k]],.92-.045*k,k===0&&mark==="ui"?()=>{
            for(const [xx,yy,ww,hh,col] of [[-.75,.65,1.45,.12,"#d2d7f4"],[-.74,.28,.85,.09,"#8da3ef"],[-.74,.02,1.2,.09,"#637ac8"],[-.74,-.52,.63,.22,"#fbe375"]] as const)
              ink([[xx*w,yy*h,d],[(xx+ww)*w,yy*h,d],[(xx+ww)*w,(yy+hh)*h,d],[xx*w,(yy+hh)*h,d]],col,true);
          }:undefined);
        }
        // Local swarms trace each part's path while the kit is rebuilding.
        if(travel>.02)for(let k=0;k<5;k++){
          const phase=i*31+k*7.1;
          const [px,py,depth]=project(x+travel*Math.sin(phase),y+travel*Math.cos(phase*1.3),z+travel*Math.sin(phase*.7));
          const r=travel*unit*.014;
          faces.push({depth,color,points:[[px-r,py,depth],[px,py-r,depth],[px+r,py,depth],[px,py+r,depth]]});
        }
      }
      faces.sort((a,b)=>a.depth-b.depth);
      for(const f of faces){
        ctx.beginPath();f.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();f.detail?.();
      }
    }
  };
}
const armPayload=14;
