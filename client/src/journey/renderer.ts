import { buildFormations, edges, stars } from "./formations";
import { ease, scenes, type Formation } from "./scenes";

const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 origin;
layout(location=1) in vec3 destination;
uniform float time, phase, fromKind, toKind, progress, aspect, pixelRatio, mobile, line;
uniform vec2 pointer;
uniform vec3 eye, look;
out float tone;
mat2 spin(float angle){ return mat2(cos(angle),sin(angle),-sin(angle),cos(angle)); }
vec3 pose(vec3 p,float kind){
  if(kind==0.) p*=1.+.13*sin(time*1.9);
  if(kind==1.) p.y+=.055*sin(p.x*4.-time*2.2);
  if(kind==2. || (kind==3. && gl_VertexID%4!=0)) p.xz=spin(time*.24)*p.xz;
  if(kind==3. && gl_VertexID%4==0){
    p.xz=spin(progress*24.+time*.30)*p.xz;
    p.yz=spin(.36)*p.yz;
    p.xy=spin(-.33)*p.xy;
  }
  if(kind==5.){
    p.xz=spin(progress*9.+time*.22)*p.xz;
    p.yz=spin(.50)*p.yz;
    p.xz=spin((progress-.85)*2.4)*p.xz;
    p.xy=spin(.18)*p.xy;
  }
  return p;
}
void main(){
  float id=float(gl_VertexID);
  float seed=fract(sin(mod(id,4093.)*12.9898)*43758.5453);
  float k=smoothstep(0.,1.,(phase-.16*seed)/.84);
  vec3 p=mix(pose(origin,fromKind),pose(destination,toKind),k);
  float arc=sin(k*3.141593)*min(1.,length(destination-origin));
  if(line<.5) p.xy+=arc*.21*vec2(cos(seed*6.283+time*.25),sin(seed*6.283+time*.25));
  if(line<.5) p+=.009*vec3(sin(progress*29.+id+time*.45),cos(progress*35.+id*.4+time*.32),0.);
  p.xz=spin(pointer.x)*p.xz;
  p.yz=spin(pointer.y)*p.yz;
  vec3 forward=normalize(look-eye);
  vec3 right=normalize(cross(forward,vec3(0,1,0)));
  vec3 up=cross(right,forward);
  vec3 rel=p-eye;
  float depth=dot(rel,forward);
  float scale=min(2.45,aspect*(mobile>.5?2.65:1.28));
  vec2 center=mobile>.5?vec2(0.,.29):vec2(.38,-.02);
  gl_Position=vec4(vec2(dot(rel,right)/aspect,dot(rel,up))*scale+center*depth,depth*.3,depth);
  gl_PointSize=pixelRatio*(1.1+seed*2.)*3.7/depth;
  tone=seed;
}`;
const fragment = `#version 300 es
precision highp float;
in float tone;
uniform float line, alpha;
out vec4 color;
void main(){
  if(line>.5){ color=vec4(.64,.72,1.,alpha*.65); return; }
  float glow=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
  vec3 tint=mix(vec3(.15,.25,.94),vec3(.29,.38,.72),tone*tone);
  color=vec4(tone>.985?vec3(.07,.12,.4):tint,glow*(.22+.46*tone));
}`;

// WebGL2 interpolates the two resident formation buffers; JavaScript updates uniforms only.
export function particleRenderer(canvas: HTMLCanvasElement, mobile: boolean) {
  const gl = canvas.getContext("webgl2",{alpha:true,antialias:true,powerPreference:"low-power"});
  if (!gl) return null;
  const program = gl.createProgram()!;
  const shaders: WebGLShader[] = [], buffers: WebGLBuffer[] = [];
  function dispose() {
    buffers.forEach(buffer=>gl!.deleteBuffer(buffer));
    shaders.forEach(shader=>gl!.deleteShader(shader));
    gl!.deleteProgram(program);
  }
  try {
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
      const shader=gl.createShader(type)!;
      shaders.push(shader);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) || "Shader compilation failed");
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error("Unable to link particle shader");
  } catch { dispose(); return null; }
  gl.useProgram(program);
  const uniforms=Object.fromEntries("time phase fromKind toKind progress aspect pixelRatio mobile line pointer eye look alpha".split(" ").map(key=>[key,gl.getUniformLocation(program,key)]));
  function upload(data: Float32Array) {
    const buffer=gl!.createBuffer()!;
    buffers.push(buffer);
    gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);
    gl!.bufferData(gl!.ARRAY_BUFFER,data,gl!.STATIC_DRAW);
    return buffer;
  }
  // Edit particle budgets here.
  const count=mobile?6000:20000;
  const shapes=buildFormations(count);
  const kinds: Formation[]=["dot","line","sphere","orbit","constellation","ring"];
  const targets=kinds.map(kind=>upload(shapes[kind]));
  const connections=upload(new Float32Array(edges.flatMap(([a,b])=>[...stars[a],...stars[b]])));
  for(const location of [0,1]) gl.enableVertexAttribArray(location);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1f(uniforms.mobile,Number(mobile));
  function bind(location:number, buffer:WebGLBuffer) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);
    gl!.vertexAttribPointer(location,3,gl!.FLOAT,false,0,0);
  }
  let oldFrom=-1;
  function resize() {
    const ratio=Math.min(window.devicePixelRatio,mobile?1.5:2);
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio));
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    gl!.viewport(0,0,canvas.width,canvas.height);
    gl!.uniform1f(uniforms.aspect,canvas.width/canvas.height);
    gl!.uniform1f(uniforms.pixelRatio,ratio);
  }
  return { resize,dispose,draw(index:number, local:number, progress:number, x:number,y:number,time:number) {
    const current=scenes[index], next=scenes[Math.min(index+1,scenes.length-1)];
    const from=kinds.indexOf(current.formation),to=kinds.indexOf(next.formation);
    const cameraMix=ease(local), morph=ease((local-.30)/.70);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for(const key of ["eye","look"] as const){
      const a=current[key],b=next[key];
      gl.uniform3f(uniforms[key],a[0]+(b[0]-a[0])*cameraMix,a[1]+(b[1]-a[1])*cameraMix,a[2]+(b[2]-a[2])*cameraMix);
    }
    gl.uniform2f(uniforms.pointer,x,y);
    gl.uniform1f(uniforms.progress,progress);
    gl.uniform1f(uniforms.time,time);
    gl.uniform1f(uniforms.phase,morph);
    gl.uniform1f(uniforms.fromKind,from);
    gl.uniform1f(uniforms.toKind,to);
    gl.uniform1f(uniforms.line,0);
    if(oldFrom!==from){ bind(0,targets[from]); bind(1,targets[to]); oldFrom=from; }
    gl.drawArrays(gl.POINTS,0,count);
    if(current.formation==="constellation"){
      bind(0,connections); bind(1,connections); oldFrom=-1;
      gl.uniform1f(uniforms.line,1);
      gl.uniform1f(uniforms.toKind,from);
      for(let i=0;i<edges.length;i++){
        gl.uniform1f(uniforms.alpha,ease((local*3.4-i/edges.length)*5)*(1-morph));
        gl.drawArrays(gl.LINES,i*2,2);
      }
    }
  }};
}
