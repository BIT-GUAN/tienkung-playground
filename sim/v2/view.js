import {read} from '../read.js'
export async function view(canvas,status){
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
const quality=document.getElementById("quality")
let mode="lite",follow=0,queued=false
let state,az=-.75,el=.32,dist=2.16,center=[.43,0,1.01],render
function draw(){
 if(!state||!render)return
 const s=Math.min(mode==="hd"?2:1,devicePixelRatio),w=Math.round(canvas.clientWidth*s),h=Math.round(canvas.clientHeight*s)
 if(!w||!h)return
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 render(w,h,state)
}
new ResizeObserver(draw).observe(canvas)
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.009;el=Math.min(1.55,Math.max(-.55,el+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];draw()}
canvas.onwheel=e=>{e.preventDefault();dist=Math.max(.15,Math.min(5,dist*Math.exp(.001*e.deltaY)));draw()}
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{
 follow=Number(b.dataset.cam)>4?Number(b.dataset.cam)===5?31:50:0
 if(follow){dist=.39;el=.18;az=follow===31?1.05:-1.05;draw();return}
 ;[az,el,dist,center]=[[-.75,.32,2.16,[.43,0,1.01]],[0,.14,1.15,[.61,0,1]],[-1.56,.05,1.28,[.54,0,1]],[0,1.55,1.4,[.55,0,1]],[-.72,.21,3.15,[.3,0,.85]]][b.dataset.cam];draw()
})
if(!gl){
 status.textContent='WebGL2 不可用 · 正视骨架'
 quality.disabled=true
 const ctx=canvas.getContext('2d')
 render=(w,h,{parents,X})=>{
  const k=Math.min(w,h)*.64,x=i=>w/2-X[i*3+1]*k,y=i=>h/2+(1-X[i*3+2])*k
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#ff7536';ctx.fillRect(x(62)-k*.2,y(62)-k*.07,.4*k,.14*k)
  ctx.lineWidth=4
  parents.forEach((p,i)=>{if(p){ctx.beginPath();ctx.moveTo(x(p),y(p));ctx.lineTo(x(i),y(i));ctx.stroke()}})
 }
}else{
const vs=`#version 300 es
layout(location=0)in vec3 aPos;
layout(location=1)in vec3 aNormal;
uniform mat4 uVP,uModel;
out vec3 vN,vP;
void main(){
 vec4 w=uModel*vec4(aPos,1.);
 vP=w.xyz;vN=mat3(uModel)*aNormal;
 gl_Position=uVP*w;
}`
const fs=`#version 300 es
precision highp float;
in vec3 vN,vP;
uniform vec4 uColor;
uniform vec3 uEye;
uniform int uFloor;
uniform mat4 uLight;
uniform highp sampler2DShadow uDepth;
uniform bool uShadow;
out vec4 frag;
float shade(float diffuse){
 if(!uShadow)return 1.;
 vec3 p=(uLight*vec4(vP,1.)).xyz*.5+.5;
 if(any(lessThan(p,vec3(.002)))||any(greaterThan(p,vec3(.998))))return 1.;
 p.z-=.00014+.00042*(1.-diffuse);
 float visibility=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
 visibility+=texture(uDepth,p+vec3(float(x),float(y),0.)/2048.);
 return visibility/9.;
}
void main(){
 vec3 v=normalize(uEye-vP);
 vec3 n=length(vN)>.01?normalize(vN):normalize(cross(dFdx(vP),dFdy(vP)));
 if(dot(n,v)<0.)n=-n;
 vec3 l=normalize(vec3(.7,-.55,1.45));
 float d=max(dot(n,l),0.);
 float f=max(dot(n,normalize(vec3(-.6,.7,.55))),0.);
 float key=shade(d);
 vec3 base=uColor.rgb;
 if(uFloor==1){
  vec2 uv=vP.xy*10.;
  vec2 line=abs(fract(uv+.5)-.5)/max(fwidth(uv),vec2(.0001));
  base=mix(vec3(.82,.86,.88),vec3(.72,.77,.80),1.-smoothstep(.0,1.,min(line.x,line.y)));
 }
 float gloss=pow(max(dot(n,normalize(l+v)),0.),48.);
 vec3 c=base*(vec3(.35,.37,.40)+vec3(.56,.54,.51)*d*key+.19*f+.075*max(n.z,0.));
 if(uFloor==0)c+=vec3(.17*gloss*key+.045*pow(1.-clamp(dot(n,v),0.,1.),3.));
 frag=vec4(c,1.);
}`
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const un={};for(const k of ['uVP','uModel','uColor','uEye','uFloor','uLight','uShadow','uDepth'])un[k]=gl.getUniformLocation(prog,k);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.SCISSOR_TEST);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const norm=a=>{let n=Math.hypot(...a);return a.map(x=>x/n)};
function look(eye,center,worldup){let f=norm(sub(center,eye)),r=norm(cross(f,worldup)),u=cross(r,f);return {r,u,mat:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1])}}
function mult(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function ortho(w,h,n=.01,f=10){return new Float32Array([2/w,0,0,0,0,2/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])}
function perspective(aspect){let f=1/Math.tan(Math.PI/8),n=.02,z=15;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])}
const depth=gl.createProgram()
gl.attachShader(depth,shader(gl.VERTEX_SHADER,vs))
gl.attachShader(depth,shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;void main(){}'))
gl.linkProgram(depth)
if(!gl.getProgramParameter(depth,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(depth))
const dv=gl.getUniformLocation(depth,'uVP'),dm=gl.getUniformLocation(depth,'uModel')
const light=mult(ortho(2.6,2.6,.1,8),look([1.75,-1.1,3.9],[.35,0,1],[0,0,1]).mat)
const shadow=gl.createTexture(),fb=gl.createFramebuffer()
gl.bindTexture(gl.TEXTURE_2D,shadow)
gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048)
for(const [key,val] of [[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val)
gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0)
gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
gl.bindFramebuffer(gl.FRAMEBUFFER,null)
gl.uniformMatrix4fv(un.uLight,false,light)
gl.uniform1i(un.uDepth,0)
function release(items){
 for(const g of items){gl.deleteVertexArray(g.va);gl.deleteBuffer(g.vb);gl.deleteBuffer(g.ib)}
}
async function upload(name){
 const [json,bytes]=await Promise.all([read(name+'2.json'),read(name+'2.gz')])
 const meta=JSON.parse(new TextDecoder().decode(json))
 if(bytes.length!==meta.bytes)throw Error('网格数据不完整')
 const a=bytes.buffer,items=[]
 try{
  for(const g of meta.geoms){
   const va=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer()
   items.push({...g,va,vb,ib})
   gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb)
   gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(a,g.vertex_offset,g.vertex_count*15),gl.STATIC_DRAW)
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0)
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,3,g.vertex_count*12)
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib)
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(a,g.index_offset,g.index_count),gl.STATIC_DRAW)
   if(gl.getError()!==gl.NO_ERROR)throw Error('显存不足，请选择性能档')
  }
  return items
 }catch(e){release(items);throw e}finally{gl.bindVertexArray(null)}
}
let body=[],hands=[],assets=[],shadowState
async function change(next){
 quality.disabled=true;status.textContent='加载'+(next==='hd'?'高清':'性能')+'模型…'
 try{
  if(!hands.length)hands=await upload('hands')
  const mesh=await upload(next)
  release(body);body=mesh;assets=body.concat(hands);mode=next;shadowState=null
  status.textContent='双 O6 原始网格 · 拖动旋转 · 滚轮缩放'
  draw()
 }catch(e){status.textContent=e.message;quality.value=mode}
 finally{quality.disabled=false}
}
quality.onchange=()=>change(quality.value)
render=(w,h,s)=>{
 if(!assets.length)return
 const {X,R}=s
 const target=follow?[0,1,2].map(i=>(X[3*follow+i]+X[3*(follow+5)+i])*.5):center
 const eye=[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)].map((v,i)=>target[i]+dist*v)
 for(const g of assets){
  const k=3*g.body,j=3*k
  const B=[R[j],R[j+3],R[j+6],0,R[j+1],R[j+4],R[j+7],0,R[j+2],R[j+5],R[j+8],0,X[k],X[k+1],X[k+2],1]
  g.world=mult(B,g.local)
 }
 const lit=mode==='hd'&&shadows
 if(lit&&shadowState!==s){
  gl.useProgram(depth);gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
  gl.viewport(0,0,2048,2048);gl.scissor(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.uniformMatrix4fv(dv,false,light)
  for(const g of assets)if(g.mesh_type!==0){
   gl.bindVertexArray(g.va);gl.uniformMatrix4fv(dm,false,g.world)
   gl.drawElements(gl.TRIANGLES,g.index_count,gl.UNSIGNED_INT,0)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);shadowState=s
 }
 gl.useProgram(prog);gl.uniform1i(un.uShadow,lit?1:0)
 gl.viewport(0,0,w,h);gl.scissor(0,0,w,h);gl.clearColor(.88,.91,.93,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform3fv(un.uEye,eye)
 gl.uniformMatrix4fv(un.uVP,false,mult(perspective(w/h),look(eye,target,[0,0,1]).mat))
 for(const g of assets){
  gl.bindVertexArray(g.va);gl.uniformMatrix4fv(un.uModel,false,g.world)
  gl.uniform4fv(un.uColor,g.rgba);gl.uniform1i(un.uFloor,g.mesh_type===0?1:0)
  gl.drawElements(gl.TRIANGLES,g.index_count,gl.UNSIGNED_INT,0)
 }
}
quality.value='lite'
await change('lite')
}
return s=>{state=s;if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw()})}}
}
