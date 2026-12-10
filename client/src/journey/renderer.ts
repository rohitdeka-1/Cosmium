import type { Library } from "./formations";
import type { Formation } from "./scenes";

export type Frame={from:Formation;to:Formation;mix:number;p:number;cx:number;cy:number;scale:number;tiltX:number;tiltY:number;cursorX:number;cursorY:number;repel:number;alpha:number;idle:number;guide:number;intro:number};
export type Engine={resize:(w:number,h:number,dpr:number)=>void;draw:(f:Frame)=>void;dispose:()=>void};
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 a; layout(location=1) in vec3 b;
layout(location=2) in vec3 ca; layout(location=3) in vec3 cb;
uniform float morph,progress,scale,dpr,repel,alpha,idle,guide,intro;
uniform vec2 viewport,center,tilt,cursor;
out vec3 tint;out float brightness;
void main(){
 float id=float(gl_VertexID), seed=fract(id*.618034);
 float k=smoothstep(0.,1.,(morph-.14*seed)/.86);
 vec3 pos=mix(a,b,k);
 float wave=sin(k*3.14159)*min(length(b-a),1.);
 float angle=seed*6.283+progress*12.;
 pos.xy+=wave*.32*vec2(cos(angle),sin(angle));
 pos.xy+=intro*.72*vec2(cos(seed*61.),sin(seed*43.));
 if(gl_VertexID%12==0)pos.y+=guide*.055*sin(id*.7+idle*1.8);
 pos.xy+=.006*vec2(sin(id+progress*66.+idle*.38),cos(seed*44.+progress*38.+idle*.30));
 pos.xy+=tilt*pos.z;
 float depth=1.-pos.z*.065;
 vec2 screen=center+vec2(pos.x,-pos.y)*scale/depth;
 vec2 diff=screen-cursor;
 screen+=diff/max(length(diff),1.)*repel*max(0.,1.-length(diff)/110.)*25.;
 gl_Position=vec4((screen/viewport*2.-1.)*vec2(1.,-1.),0.,1.);
 gl_PointSize=dpr*(1.3+seed*2.)/depth;
 tint=mix(ca,cb,k);brightness=alpha*(.62+.38*seed);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 tint;in float brightness;out vec4 color;
void main(){float d=length(gl_PointCoord-.5)*2.;color=vec4(tint,brightness*(1.-smoothstep(.1,1.,d)));}`;

export function gpuRenderer(canvas:HTMLCanvasElement,lib:Library):Engine|null{
 const gl=canvas.getContext("webgl2",{alpha:true,antialias:false});
 if(!gl)return null;
 const program=gl.createProgram()!, buffers:WebGLBuffer[]=[],shaders:WebGLShader[]=[];
 const dispose=()=>{buffers.forEach(b=>gl.deleteBuffer(b));shaders.forEach(s=>gl.deleteShader(s));gl.deleteProgram(program);};
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
   const shader=gl.createShader(type)!;shaders.push(shader);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){dispose();return null;}gl.attachShader(program,shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){dispose();return null;}
 gl.useProgram(program);
 function upload(data:Float32Array){
   const buffer=gl!.createBuffer()!;buffers.push(buffer);gl!.bindBuffer(gl!.ARRAY_BUFFER,buffer);gl!.bufferData(gl!.ARRAY_BUFFER,data,gl!.STATIC_DRAW);return buffer;
 }
 const clouds=Object.fromEntries(Object.entries(lib.clouds).map(([key,c])=>[key,[upload(c.positions),upload(c.colors)]]));
 const u=Object.fromEntries("morph progress scale dpr repel alpha viewport center tilt cursor idle guide intro".split(" ").map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
 let previous="";
 return {dispose,resize(w,h,dpr){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(u.viewport,w,h);gl.uniform1f(u.dpr,dpr);},
 draw(f){
   gl.clear(gl.COLOR_BUFFER_BIT);
   const key=f.from+f.to;
   if(previous!==key){
     [clouds[f.from][0],clouds[f.to][0],clouds[f.from][1],clouds[f.to][1]].forEach((b,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);});previous=key;
   }
   gl.uniform1f(u.idle,f.idle);gl.uniform1f(u.guide,f.guide);gl.uniform1f(u.intro,f.intro);
   gl.uniform1f(u.morph,f.mix);gl.uniform1f(u.progress,f.p);gl.uniform1f(u.scale,f.scale);gl.uniform1f(u.repel,f.repel);gl.uniform1f(u.alpha,f.alpha);
   gl.uniform2f(u.center,f.cx,f.cy);gl.uniform2f(u.tilt,f.tiltX,f.tiltY);gl.uniform2f(u.cursor,f.cursorX,f.cursorY);
   gl.drawArrays(gl.POINTS,0,lib.clouds.orb.positions.length/3);
 }};
}
