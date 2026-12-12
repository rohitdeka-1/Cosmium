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
    if(i%6===0) put(3,1.52*Math.cos(angle),.49*Math.sin(angle)+.32*Math.cos(angle),1.3*Math.sin(angle));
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
varying float brightness,tint;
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
varying float brightness,tint;
void main(){
  float d=length(gl_PointCoord-.5)*2.;
  vec3 col=mix(vec3(.23,.85,1.),vec3(.56,.3,1.),tint);
  float core=1.-smoothstep(.05,.44,d);
  gl_FragColor=vec4(mix(col,vec3(.84,.94,1.),core*.38),brightness*(core*.58+pow(max(0.,1.-d),2.)*.65));
}`;

const planetFragment = `
varying vec3 vNormal,vLocal;
uniform float clock,alpha;
float hash(vec3 p){
  p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  vec2 v=vec2(0.,1.);
  return mix(mix(mix(hash(i),hash(i+v.yxx),f.x),mix(hash(i+v.xyx),hash(i+v.yyx),f.x),f.y),
    mix(mix(hash(i+v.xxy),hash(i+v.yxy),f.x),mix(hash(i+v.xyy),hash(i+v.yyy),f.x),f.y),f.z);
}
void main(){
  vec3 n=normalize(vNormal), p=vLocal*3.;
  float gas=noise(p)+.32*noise(p*3.+clock*.035);
  #ifndef MOBILE
    gas+=.15*noise(p*7.)+.07*noise(p*15.);
  #endif
  float bands=sin(p.y*10.+gas*10.+p.x*1.8)*.5+.5;
  float rim=pow(1.-max(n.z,0.),2.3);
  float light=smoothstep(-.46,.98,dot(n,normalize(vec3(-.7,.55,.35))));
  vec3 surface=mix(vec3(.42,.17,.92),vec3(.22,.9,1.),smoothstep(.25,1.25,gas*.69+bands*.44+p.y*.09));
  vec3 color=surface*(.14+light*.86)+rim*vec3(.36,.8,1.);
  gl_FragColor=vec4(color,alpha);
}`;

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
  const sky=new T.Points(starsGeo,new T.PointsMaterial({color:0xb7cdfb,size:1.4,sizeAttenuation:false,transparent:true,opacity:.42}));
  scene.add(sky);
  const globe=new T.Mesh(new T.SphereGeometry(1,64,48),new T.ShaderMaterial({
    uniforms:{clock,alpha:uni(1)},transparent:true,
    vertexShader:`varying vec3 vNormal,vLocal;
      void main(){ vNormal=normalMatrix*normal; vLocal=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:planetFragment
  }));
  scene.add(globe);
  const glowCanvas=document.createElement('canvas');
  glowCanvas.width=glowCanvas.height=128;
  const ctx=glowCanvas.getContext('2d'), gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [stop,alpha] of [[0,1],[.06,.94],[.18,.42],[.5,.12],[1,0]])
    gradient.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
  ctx.fillStyle=gradient; ctx.fillRect(0,0,128,128);
  const texture=new T.CanvasTexture(glowCanvas);
  function sprite(color) {
    const item=new T.Sprite(new T.SpriteMaterial({map:texture,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(item); return item;
  }
  const light=sprite(0x5ee7ff), guide=sprite(0xffb454);
  const trail=Array.from({length:30},()=>sprite(0xffb454));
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
      globe.material.defines=small?{MOBILE:1}:{};
      globe.material.needsUpdate=true;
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
    uniforms.opacity.value=.19+.45*smooth(9,16,p)-.61*smooth(18,23,p)+.09*smooth(29,35,p)
      -.095*smooth(63,70,p)+.69*smooth(82,94,p);
    globe.visible=p>30 && p<69;
    globe.position.copy(cloud.position);
    globe.scale.setScalar(radius);
    globe.rotation.set(.24,t*.11+pointer.x*.0349,-.26);
    globe.material.uniforms.alpha.value=smooth(30,33,p)*(1-smooth(63,69,p));
    light.position.copy(cloud.position);
    const flash=Math.exp(-((p-31)**2)*1.6);
    light.scale.setScalar(p<27?.15+.02*Math.sin(t*3):radius*5+.44*flash);
    light.material.opacity=(1-smooth(10,19,p))+.64*flash+.5*smooth(31,36,p)*(1-smooth(62,69,p));
    const orbit=smooth(46,51,p)*(1-smooth(61,65,p));
    function place(item,i){
      item.visible=orbit>0;
      if(!item.visible) return;
      const a=t*.75-i*.025;
      item.position.set(x+radius*(1.52*Math.cos(a)+3*(1-orbit)),y+radius*(.49*Math.sin(a)+.32*Math.cos(a)),radius*1.3*Math.sin(a));
      item.scale.setScalar(radius*(i===0?.74:.18*(1-i/34)));
      item.material.opacity=orbit*(i===0?1:.72*(1-i/31));
    }
    place(guide,0);
    trail.forEach((part,i)=>place(part,i+1));
    renderer.render(scene,camera);
  }
  return {resize,render,pointer:(x,y)=>aim.set(x,y)};
}
