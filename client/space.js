// All coordinates use viewport-height units, with the camera looking along -Z.
const clamp = x => Math.max(0,Math.min(1,x));
function smooth(a,b,p) {
  const x=clamp((p-a)/(b-a));
  return x*x*(3-2*x);
}
const tau=Math.PI*2;
const random=Math.random;

function glyphPixels() {
  const canvas=document.createElement('canvas');
  canvas.width=1100; canvas.height=100;
  const ctx=canvas.getContext('2d');
  ctx.font='64px "JetBrains Mono", monospace';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(document.querySelector('.editor code').textContent,550,50);
  const pixels=ctx.getImageData(0,0,1100,100).data, samples=[];
  for(let i=3;i<pixels.length;i+=4) if(pixels[i]>120) samples.push(i>>2);
  return samples;
}

// Each particle keeps its identity. Only the two active position buffers change.
function formations(count,nodes) {
  const shapes=Array.from({length:6},()=>new Float32Array(count*3));
  const samples=glyphPixels();
  for(let i=0;i<count;i++){
    const angle=random()*tau, z=random()*2-1, r=Math.sqrt(1-z*z);
    const x=r*Math.cos(angle), y=r*Math.sin(angle);
    const put=(s,a,b,c)=>shapes[s].set([a,b,c],i*3);
    // A sparse halo of dust spirals around the bright central dot.
    const dust=i%9===0;
    const d=dust?.035+.32*random()**1.8:.012*random()**3;
    put(0,x*d,y*d*(dust?.48:1),z*d);
    const pixel=samples[Math.floor(random()*samples.length)];
    put(1,(pixel%1100-550)/884,(50-Math.floor(pixel/1100))/884,0);
    const shell=dust?1.04+.21*random():1;
    put(2,x*shell,y*shell,z*shell);
    if(i%6===0) put(3,x*.11,y*.11,z*.11);
    else put(3,x,y,z);
    const index=(dust?Math.floor(i/9):i)%nodes.length;
    const node=nodes[index],spread=.035*random()**3;
    if(dust){
      const next=nodes[(index+1)%nodes.length];
      const along=random();
      put(4,(node[0]+(next[0]-node[0])*along)/100-.5+x*.005,
        .5-(node[1]+(next[1]-node[1])*along)/100+y*.006,z*.006);
    }else put(4,node[0]/100-.5+x*spread,.5-node[1]/100+y*spread,z*spread);
    const radius=.74+random()**1.6*.56;
    const phi=radius*5+(i%5)*tau/5+(random()-.5)*1.15;
    put(5,radius*Math.cos(phi),radius*Math.sin(phi),(random()-.5)*.13);
  }
  return shapes;
}

const vertex = `
attribute vec3 target;
uniform float blend,clock,dpr,phase,opacity;
uniform vec3 fromScale,toScale;
varying float brightness,tint,amber;
void main(){
  float seed=fract(float(gl_VertexID)*.618034);
  vec3 a=position*fromScale;
  vec3 b=target*toScale;
  float k=blend;
  if(phase<.5) k=smoothstep(0.,1.,clamp(blend*1.65-.65*(target.x+.5),0.,1.));
  bool dust=(gl_VertexID%9)==0;
  if(phase<.5 && dust){
    float spin=clock*.18+length(a)*5.;
    a.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*a.xy;
  }
  float orbitWeight=phase==2.?k:(phase==3.?1.-k:0.);
  amber=(gl_VertexID%6)==0?orbitWeight:0.;
  float angle=clock*.75-seed*seed*.65;
  vec3 orbit=vec3(1.52*cos(angle),.49*sin(angle)+.32*cos(angle),1.3*sin(angle));
  if(amber>0.) {
    if(phase==2.) b+=orbit*toScale;
    else a+=orbit*fromScale;
  }
  vec3 pos=mix(a,b,k);
  pos.y+=sin(seed*67.+clock*1.5)*sin(k*3.14159)*.045;
  if(phase>3.5) {
    float angle=(1.-k)*5.+clock*.054;
    mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    vec2 ring=turn*b.xy;
    ring.y*=.68;
    ring.y+=ring.x*.12;
    pos.xy=mix(a.xy,ring,k);
  }
  float sweep=sin(k*3.14159);
  if(dust){
    float arc=seed*6.28318+k*4.;
    pos.xy+=sweep*.105*vec2(cos(arc),sin(arc)*.68);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
  gl_PointSize=dpr*(1.+seed*2.+(dust?1.8+sweep:0.));
  tint=clamp(seed*.48+pos.x*.8+.22,0.,1.);
  brightness=opacity*(.42+.58*seed);
  if(dust) brightness=max(brightness,.33+.19*sin(clock*1.4+seed*55.)+.26*sweep);
  if(phase>3.5 && mod(float(gl_VertexID),6.)>3.5) brightness*=mix(.12,1.,k);
}`;
const fragment = `
varying float brightness,tint,amber;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  vec3 col=mix(vec3(.43,.73,.94),vec3(.90,.79,.56),tint);
  col=mix(col,vec3(1.,.65,.26),amber);
  float core=1.-smoothstep(.05,.44,d);
  gl_FragColor=vec4(mix(col,vec3(.99,.96,.84),core*.38),brightness*(core*.58+pow(max(0.,1.-d),2.)*.65));
}`;

// The static layout paints the same formations once, without a WebGL dependency.
export function staticParticles(nodes){
  const shapes=formations(3600,nodes);
  document.querySelectorAll(".scene").forEach((section,index)=>{
    const canvas=document.createElement("canvas");
    canvas.className="particle-still";canvas.setAttribute("aria-hidden","true");
    canvas.width=960;canvas.height=640;
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    const positions=shapes[index];
    const scale=[860,910,205,186,880,300][index];
    for(let j=0;j<positions.length;j+=3){
      const guide=index===3 && j/3%6===0;
      const x=positions[j]+(guide?1.4:0);
      const y=positions[j+1]+(guide?.53:0);
      ctx.fillStyle=guide?"#ffb454":j%5===0?"#cdb789":"#a9d5e9";
      ctx.globalAlpha=.35+.4*(positions[j+2]+1)*.5;
      ctx.fillRect(480+x*scale,320-y*scale*(index===5?.62:index===4?.55:1),2,2);
    }
    (section.querySelector(".visual")||section).prepend(canvas);
  });
}

export function createSpace(T,stage,nodes,mobile) {
  const renderer=new T.WebGLRenderer({canvas:stage.querySelector('canvas'),alpha:true,antialias:true});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(45,1,.01,30);
  const uni=value=>({value});
  const clock=uni(0);
  const uniforms={clock,blend:uni(0),phase:uni(0),dpr:uni(1),opacity:uni(1),
    fromScale:uni(new T.Vector3()),toScale:uni(new T.Vector3())};
  const geometry=new T.BufferGeometry();
  const cloud=new T.Points(geometry,new T.ShaderMaterial({uniforms,vertexShader:vertex,
    fragmentShader:fragment,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  cloud.frustumCulled=false;
  scene.add(cloud);
  const starsGeo=new T.BufferGeometry();
  const stars=new Float32Array(480*3);
  for(let i=0;i<stars.length;i+=3){
    stars[i]=(random()-.5)*5; stars[i+1]=(random()-.5)*2.8; stars[i+2]=-random()*1.6;
  }
  starsGeo.setAttribute('position',new T.BufferAttribute(stars,3));
  const sky=new T.Points(starsGeo,new T.PointsMaterial({color:0xd6dfc5,size:1.4,sizeAttenuation:false,transparent:true,opacity:.42}));
  scene.add(sky);
  const pointer=new T.Vector2(), aim=new T.Vector2();
  let aspect,small,shapes,phase=-1;
  function resize(){
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w || !h) return;
    aspect=w/h;
    camera.aspect=aspect;
    renderer.setPixelRatio(uniforms.dpr.value=Math.min(devicePixelRatio,2));
    renderer.setSize(w,h,false);
    if(small!==mobile.matches){
      small=mobile.matches;
      geometry.dispose();
      shapes=formations(small?6000:20000,nodes).map(data=>new T.BufferAttribute(data,3));
      phase=-1;
    }
  }
  function render(p,dt){
    const t=clock.value+=dt;
    pointer.lerp(aim,1-Math.exp(-dt*4));
    const z=1.26+.09*smooth(60,73,p)-.06*smooth(85,98,p);
    camera.position.z=z;
    camera.fov=2*Math.atan(.5/z)*180/Math.PI;
    camera.rotation.z=.009*Math.sin(p*.06);
    camera.updateProjectionMatrix();
    sky.rotation.set(pointer.y*.0349,pointer.x*.0349,t*.003);
    const side=smooth(10,18,p)*(1-smooth(82,91,p));
    const x=(small?-.01:.2)*aspect*side;
    const y=(small?.14:0)*side+(small?.18:0)*smooth(82,92,p);
    cloud.position.set(x,y,0);
    const size=Math.min(small?.255:.17,aspect*(small?.24:.135));
    const radius=size*(.025+.975*smooth(31,37,p))*(1-.97*smooth(61,68,p));
    const ring=Math.min(small?.57:.46,aspect*(small?.39:.36));
    // Morph windows overlap the outgoing and incoming text holds in main.js.
    const next=p<25?0:p<41?1:p<56?2:p<76?3:4;
    if(next!==phase){
      phase=next;
      geometry.setAttribute('position',shapes[phase]);
      geometry.setAttribute('target',shapes[phase+1]);
      uniforms.phase.value=phase;
    }
    const windows=[[10,22],[30,37],[45,52],[62,72],[82,94]];
    uniforms.blend.value=smooth(...windows[phase],p);
    function scale(v,index){
      if(index===0) v.setScalar(.6+.12*Math.sin(t*3));
      if(index===1) v.setScalar(aspect*(small?.72:.365)*(1-smooth(27,31,p)));
      if(index===2 || index===3) v.setScalar(radius);
      if(index===4) v.set(aspect*(small?.84:.44),small?.38:.64,1);
      if(index===5) v.setScalar(ring);
    }
    scale(uniforms.fromScale.value,phase);
    scale(uniforms.toScale.value,phase+1);
    uniforms.opacity.value=.36+.24*smooth(10,22,p)+.14*smooth(82,94,p);
    renderer.render(scene,camera);
  }
  return {resize,render,pointer:(x,y)=>aim.set(x,y)};
}
