// Hero motion controls. Duration is in seconds; displacements are fractions of the view.
const LOOP_SECONDS = 21;
const STRENGTH = { billow: 0.013, slices: 0.011, mosaic: 0.024 };

const vertex = `
attribute vec2 position;
varying vec2 uv;
void main(){
  uv=position*vec2(.5,-.5)+.5;
  gl_Position=vec4(position,0.,1.);
}`;

const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D sky;
uniform vec2 cover;
uniform float aspect, phase, refraction;
uniform vec3 strength;

float hash(vec2 p){
  vec3 h=fract(vec3(p.xyx)*.1031);
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
  vec2 cell=floor(p), t=fract(p);
  t=t*t*(3.-2.*t);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),t.x),
             mix(hash(cell+vec2(0,1)),hash(cell+1.),t.x),t.y);
}
void main(){
  vec2 cycle=vec2(cos(phase),sin(phase));
  vec2 screen=uv*vec2(aspect,1.);
  float motion=mix(1.,.24,smoothstep(.42,.82,uv.y));
  vec2 flow=vec2(noise(screen*2.8+cycle*.55),noise(screen*3.1-cycle*.65+7.))-.5;
  vec2 warp=flow*strength.x;
  float band=screen.x*46.;
  float seed=hash(vec2(floor(band),11.));
  float bevel=smoothstep(0.,.09,fract(band))*(1.-smoothstep(.91,1.,fract(band)));
  warp.y+=strength.y*bevel*sin(phase+6.283185*seed)*(.3+.7*seed);

  vec2 grid=screen*vec2(10.,8.);
  vec2 cell=floor(grid), t=fract(grid);
  vec2 edge=smoothstep(vec2(0.),vec2(.065),min(t,1.-t));
  float pane=hash(cell+19.);
  float glass=edge.x*edge.y*smoothstep(.36,.86,pane)*(.55+.45*cos(phase+pane*12.));
  warp.y+=strength.z*glass*(sin(phase+pane*8.)+.45*(t.y-.5));
  float zoom=1.055+.014*(1.-cycle.x);
  vec2 view=(uv-.5)/zoom+.5+vec2(.012*cycle.y,.006*cycle.x)*motion+warp*motion*refraction;
  vec2 source=view*cover+(1.-cover)*vec2(.5,.43);
  vec2 smear=vec2(0.,cover.y*.004*glass*motion*refraction);
  vec3 color=texture2D(sky,source).rgb*.6+
    .2*(texture2D(sky,source-smear).rgb+texture2D(sky,source+smear).rgb);
  gl_FragColor=vec4(color,1.);
}`;

export function startHeroGlass(layer){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const image=layer.querySelector('img'),canvas=layer.querySelector('canvas');
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false});
  if(!gl)return;

  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return;}
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const cover=gl.getUniformLocation(program,'cover'),aspect=gl.getUniformLocation(program,'aspect');
  const phase=gl.getUniformLocation(program,'phase');
  const refraction=gl.getUniformLocation(program,'refraction');
  gl.uniform1f(refraction,1);
  gl.uniform3f(gl.getUniformLocation(program,'strength'),STRENGTH.billow,STRENGTH.slices,STRENGTH.mosaic);
  let ready=false,active=true,visible=false,frame=0,last=0,elapsed=0;
  function resize(){
    const w=layer.clientWidth,h=layer.clientHeight;
    if(!w || !h || !image.naturalWidth)return;
    const ratio=Math.min(devicePixelRatio,1.5),view=w/h,photo=image.naturalWidth/image.naturalHeight;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(cover,Math.min(1,view/photo),Math.min(1,photo/view));gl.uniform1f(aspect,view);
  }
  function draw(time){
    elapsed=(elapsed+(last?Math.min(time-last,100):0))%(LOOP_SECONDS*1000);
    last=time;
    gl.uniform1f(phase,elapsed*Math.PI*2/(LOOP_SECONDS*1000));
    gl.drawArrays(gl.TRIANGLES,0,3);
    canvas.hidden=false;
    frame=requestAnimationFrame(draw);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    if(ready && active && visible && !document.hidden)frame=requestAnimationFrame(draw);
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  observer.observe(layer);
  const sizes=new ResizeObserver(resize);
  sizes.observe(layer);
  document.addEventListener('visibilitychange',sync);
  const lost=()=>{ready=false;canvas.hidden=true;sync();};
  canvas.addEventListener('webglcontextlost',lost);
  let disposed=false,texture;
  image.decode().then(()=>{
    if(disposed || gl.isContextLost())return;
    texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    resize();ready=true;sync();
  }).catch(()=>{if(!disposed)canvas.hidden=true;});
  return {setRefraction(value){gl.uniform1f(refraction,value);},setActive(value){active=value;sync();},dispose(){
    disposed=true;active=false;sync();observer.disconnect();sizes.disconnect();
    document.removeEventListener('visibilitychange',sync);canvas.removeEventListener('webglcontextlost',lost);
    if(texture)gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);gl.deleteProgram(program);canvas.hidden=true;
  }};
}
