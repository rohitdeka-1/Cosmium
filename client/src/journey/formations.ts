import { assets } from "./assets/catalog";
import type { Formation } from "./scenes";

export const palette=["#020c3c","#0021ef","#475bd2","#8394ee","#aab9f6","#d2d7f4","#f2f1e4"];
type RGB=[number,number,number];
const colors=palette.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255) as RGB);
export type Cloud={positions:Float32Array; colors:Float32Array};
export type Library={clouds:Record<Formation,Cloud>; images:Record<string,HTMLImageElement>;meshes:Record<string,number[][]>};
const tau=2*Math.PI;
export function pathPoint(t:number){
  return [1.06*Math.sin(t*tau*1.18-.8),1.12-2.26*t+.21*Math.sin(t*tau*2)];
}
async function image(url:string){
  const img=new Image(); img.src=url; await img.decode(); return img;
}
async function mesh(url:string){
  const response=await fetch(url);
  if(!response.ok || !response.body) throw Error("Could not load "+url);
  // Browsers already decode gzip when the host sends Content-Encoding.
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes[0]!==0x1f || bytes[1]!==0x8b) return JSON.parse(new TextDecoder().decode(bytes)) as number[][];
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).json() as number[][];
}
function sampler(data:number[], random:()=>number){
  let sum=0;
  const ends=data.map(weight=>sum+=weight);
  return ()=>{
    const target=random()*sum;
    let lo=0,hi=ends.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(ends[mid]<target)lo=mid+1;else hi=mid;}
    return lo;
  };
}
function pixels(source:CanvasImageSource,width:number,height:number){
  const el=document.createElement("canvas");el.width=width;el.height=height;
  const ctx=el.getContext("2d")!;
  ctx.drawImage(source,0,0,width,height);
  return ctx.getImageData(0,0,width,height).data;
}
// Quantized triangle files are sampled by surface area. Photo samples retain local luminance.
export async function loadFormations(count:number):Promise<Library>{
  const names=["bust","keycap","monitor","book"] as const;
  const [imagesArray,meshes]=await Promise.all([
    Promise.all(Object.entries(assets).map(async([name,asset])=>[name,await image(asset.image)] as const)),
    Promise.all(names.map(name=>mesh(assets[name].mesh))),
  ]);
  const images=Object.fromEntries(imagesArray);
  let seed=137;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const clouds={} as Record<Formation,Cloud>;
  function allocate(name:Formation){
    return clouds[name]={positions:new Float32Array(count*3),colors:new Float32Array(count*3)};
  }
  function write(cloud:Cloud,i:number,x:number,y:number,z:number,color:RGB){
    cloud.positions.set([x,y,z],i*3);cloud.colors.set(color,i*3);
  }
  for(const [j,name] of names.entries()){
    const records=meshes[j], cloud=allocate(name);
    const pick=sampler(records.map(t=>{
      const a=t[3]-t[0],b=t[4]-t[1],c=t[5]-t[2],d=t[6]-t[0],e=t[7]-t[1],f=t[8]-t[2];
      return Math.hypot(b*f-c*e,c*d-a*f,a*e-b*d);
    }),random);
    for(let i=0;i<count;i++){
      const t=records[pick()],u=Math.sqrt(random()),v=random();
      for(let k=0;k<3;k++)cloud.positions[i*3+k]=((1-u)*t[k]+u*(1-v)*t[k+3]+u*v*t[k+6])/1000;
      cloud.colors.set(colors[t[9]],i*3);
    }
  }
  const photo=allocate("learner"), bitmap=pixels(images.learner,160,200);
  const pickPixel=sampler(Array.from({length:160*200},(_,i)=>.09+bitmap[i*4+1]/255),random);
  const glyph=document.createElement("canvas");glyph.width=160;glyph.height=80;
  const ctx=glyph.getContext("2d")!;ctx.font="bold 64px monospace";ctx.fillText("</>",15,59);
  const glyphs=pixels(glyph,160,80), pickGlyph=sampler(Array.from({length:12800},(_,i)=>glyphs[i*4+3]),random);
  const orb=allocate("orb"),ring=allocate("ring"),path=allocate("path"),pair=allocate("pair");
  for(let i=0;i<count;i++){
    const pixel=pickPixel(),tone=bitmap[pixel*4+1]/255;
    write(photo,i,((pixel%160)/159-.5)*1.85,(.5-Math.floor(pixel/160)/199)*2.32,tone*.04,
      [.014+tone*.81,.055+tone*.81,.29+tone*.68]);
    if(i%12===0){ // Companion stream with sparse warm sparks.
      const t=random();
      write(photo,i,-1.63+t*.85,.45*Math.sin(t*tau)+t*.28,random()*.1,i%36===0?[.984,.89,.459]:colors[4]);
    }
    // Nested particle belts form a tilted iris around a hot filament core.
    const band=i%13,azimuth=i*2.39996323;
    const scatter=random()-.5;
    const radius=band<2?.18+random()*.22:.53+(band-2)*.066;
    const belt=radius+.018*Math.sin(azimuth*6+band)+scatter*.016;
    const dx=Math.cos(azimuth)*belt,dy=Math.sin(azimuth)*belt;
    const depth=.12*Math.sin(azimuth*3+band)+scatter*.06;
    const y=dy*.83+depth*.36;
    const bright=.58+.42*(.5+.5*Math.cos(azimuth*3+band*.7));
    const tint:RGB=band===9?[bright,bright*.81,.36]:band<2?[.76,.96,1]:
      [.20+bright*.24,bright*(band%3===0?.72:1),1];
    write(orb,i,dx*.96-y*.28,dx*.28+y*.96,depth-dy*.36,tint);
    const t=random(),[px,py]=pathPoint(t);
    write(path,i,px+(random()-.5)*.055,py+(random()-.5)*.055,random()*.075,colors[i%9?4:6]);
    const rad=.91+random()**2*.48,angle=rad*5+(i%5)*tau/5+random()*.78;
    write(ring,i,Math.cos(angle)*rad*1.5,Math.sin(angle)*rad*.70+.12*Math.cos(angle),Math.sin(angle)*.25,colors[2+i%5]);
    const side=i%2===0?-1:1,src=side<0?clouds.keycap:clouds.monitor;
    for(let k=0;k<3;k++){
      pair.positions[i*3+k]=src.positions[i*3+k]*.68+(k===0?side*1.72:0);
      pair.colors[i*3+k]=src.colors[i*3+k];
    }
    if(i%15===0){
      const g=pickGlyph();
      write(clouds.monitor,i,((g%160)/160-.5)*1.2-.16,(.5-Math.floor(g/160)/80)*.6+.08,.65,colors[5]);
    }
  }
  return {clouds,images,meshes:Object.fromEntries(names.map((n,i)=>[n,meshes[i].sort((a,b)=>(a[2]+a[5]+a[8])-(b[2]+b[5]+b[8]))]))};
}
