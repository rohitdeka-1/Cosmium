// Dimensions are in stud units. An omitted piece folds into the assembly's centre.
export type Pose = { x:number; y:number; z:number; w:number; h:number; d:number; turn:number; roll:number; mark:string; tint?:string };
const part=(x:number,y:number,z:number,w=1,h=.45,d=1,mark="",turn=0,roll=0):Pose=>({x,y,z,w,h,d,mark,turn,roll});
const kitSize=40;
const poseSets:Pose[][]=Array.from({length:7},()=>[]);
const [loose,key,display,arm,stairs,device,action]=poseSets;
for(let i=0;i<kitSize;i++){
  // An exploded, three-layer cube establishes the reusable kit in the hero.
  const col=i%4,row=Math.floor(i/4)%3,layer=Math.floor(i/12);
  loose.push(part((col-1.5)*1.04+.16*Math.sin(i), (layer-1.3)*1.06, (row-1)*1.08,
    .86,.42+.12*(i%3),.86,i===17?"</>":i%3===0?"stud":"",.08*Math.sin(i),.05*Math.cos(i)));
}
for(let tier=0;tier<3;tier++)for(let col=0;col<3;col++)for(let row=0;row<3;row++){
  const size=1.24-tier*.12;
  key.push(part((col-1)*size,tier*.43-.55,(row-1)*size,size-.025,.43,size-.025));
}
key.push(part(0,.65,0,2.97,.26,2.97,"codeTop"));
function monitor(out:Pose[],scale=1,offset=0){
  const bits=[part(0,-1.55,0,2.6,.24,1.5),part(0,-1.05,0,.7,.85,.7),
    part(0,.35,0,3.85,2.22,1.04),part(0,.42,.59,3.48,1.87,.17),
    part(0,.42,.71,3.12,1.56,.1,"ui"),part(1.48,-.57,.6,.22,.1,.1)];
  for(const p of bits)out.push({...p,x:p.x*scale+offset,y:p.y*scale,z:p.z*scale,w:p.w*scale,h:p.h*scale,d:p.d*scale});
}
monitor(display);
// A low-profile keyboard and mouse complete the desktop silhouette.
display.push(part(-.08,-1.62,1.38,2.68,.12,.86));
for(let row=0;row<2;row++){
  for(let col=0;col<6;col++){
    const keycap=part(-1.14+col*.42,-1.51,1.18+row*.39,.34,.1,.29);
    display.push({...keycap,tint:col===5?"#7ad6c1":"#a6b6e7"});
  }
}
display.push({...part(1.78,-1.54,1.29,.52,.25,.78),tint:"#e5dbcd"});
monitor(arm,.66,-1.05);
arm.push(part(1.5,-1.27,0,1.35,.32,1.25),part(1.5,-.88,0,.64,.52,.62),
  part(1.72,-.12,0,.43,1.45,.45,"",0,-.38),part(1.96,.52,0,.66,.64,.65,"stud"),
  part(1.34,1,0,.41,1.49,.4,"",0,.95),part(.78,1.38,0,.57,.55,.58),
  part(.42,1.25,.2,.49,.14,.16),part(.42,1.25,-.2,.49,.14,.16),part(.28,1.05,0,.42,.42,.42,"stud"));
for(let s=0;s<5;s++)for(let level=0;level<=s;level++)
  stairs.push(part((s-2)*.86,level*.5-1.2,0,.84,.48,1.65,level===s?"stud":""));
stairs.push(part(.86,.83,0,.32,.48,.32),part(.86,1.23,0,.4,.36,.36));
device.push(part(0,0,0,2.05,3.5,.48),part(0,.03,.27,1.81,3.16,.1,"ui"),part(0,1.45,.35,.52,.1,.08),
  part(1.06,.76,0,.08,.44,.16),part(-1.06,.58,0,.08,.35,.16));
// Swatches and a miniature layout sit beside the finished device.
device.push({...part(-1.83,-.32,0,.98,1.35,.16,"",.1,-.1),tint:"#343048"});
for(const [i,tint] of ["#e99a82","#f4cc80","#83cfc3"].entries()){
  device.push({...part(-1.83,-.72+i*.39,.12,.69,.25,.09,"",.1,-.1),tint});
}
device.push({...part(1.72,.1,-.1,1.08,1.02,.15,"",-.16,.08),tint:"#928cbd"},
  {...part(1.72,.1,.04,.87,.78,.12,"ui",-.16,.08),tint:"#142135"});
action.push(part(0,0,0,3.75,.92,1.25),part(0,.49,0,3.54,.17,1.13,"enter"));
// Flanking keys turn the return key into a compact command pad.
for(const side of [-1,1]){
  action.push({...part(side*2.36,-.13,-.05,.76,.65,1.15),tint:"#544d81"},
    {...part(side*2.36,.24,-.05,.65,.16,.99,"stud"),tint:side<0?"#aaa1e1":"#87cabc"});
}
export const pieceColors=["#3652ed","#d2d7f4","#223484","#f2f1e4","#667ad7","#fbe375"];
export function kitPose(scene:number,i:number):Pose {
  return poseSets[scene][i] ?? part(0,0,0,0,0,0);
}
export const kitCount=kitSize;
