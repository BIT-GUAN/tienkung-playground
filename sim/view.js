import {read} from './read.js'
export async function view(canvas,status){
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true})
let state,az=-.75,el=.32,dist=2.16,center=[.43,0,1.01],render
function draw(){
 if(!state||!render)return
 const s=Math.min(2,devicePixelRatio),w=Math.round(canvas.clientWidth*s),h=Math.round(canvas.clientHeight*s)
 if(!w||!h)return
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 render(w,h,state)
}
new ResizeObserver(draw).observe(canvas)
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{if(!drag)return;az-=(e.clientX-drag[0])*.009;el=Math.min(1.55,Math.max(-.55,el+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];draw()}
canvas.onwheel=e=>{e.preventDefault();dist=Math.max(.35,Math.min(5,dist*Math.exp(.001*e.deltaY)));draw()}
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>{
 ;[az,el,dist,center]=[[-.75,.32,2.16,[.43,0,1.01]],[0,.14,1.15,[.61,0,1]],[-1.56,.05,1.28,[.54,0,1]],[0,1.55,1.4,[.55,0,1]],[-.72,.21,3.15,[.3,0,.85]]][b.dataset.cam];draw()
})
if(!gl){
 status.textContent='WebGL2 不可用 · 正视骨架'
 const ctx=canvas.getContext('2d')
 render=(w,h,{parents,X})=>{
  const k=Math.min(w,h)*.64,x=i=>w/2-X[i*3+1]*k,y=i=>h/2+(1-X[i*3+2])*k
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#ff7536';ctx.fillRect(x(62)-k*.2,y(62)-k*.07,.4*k,.14*k)
  ctx.lineWidth=4
  parents.forEach((p,i)=>{if(p){ctx.beginPath();ctx.moveTo(x(p),y(p));ctx.lineTo(x(i),y(i));ctx.stroke()}})
 }
}else{
const vs="#version 300 es\nprecision highp float;layout(location=0)in vec3 aPos;layout(location=1)in vec3 aNormal;uniform mat4 uVP;uniform mat4 uModel;out vec3 vN;out vec3 vP;void main(){vec4 w=uModel*vec4(aPos,1.);vP=w.xyz;vN=mat3(uModel)*aNormal;gl_Position=uVP*w;}";
const fs="#version 300 es\nprecision highp float;in vec3 vN;in vec3 vP;uniform vec4 uColor;uniform vec3 uEye;uniform int uFloor;out vec4 frag;void main(){vec3 n=normalize(vN);vec3 l=normalize(vec3(-.4,-.5,1.));vec3 v=normalize(uEye-vP);float d=max(dot(n,l),0.);float f=max(dot(n,normalize(vec3(.6,.4,.8))),0.);float spec=pow(max(dot(n,normalize(l+v)),0.),30.);vec3 base=uColor.rgb;if(uFloor==1){float g=max(1.-smoothstep(.008,.035,abs(fract(vP.x*10.+.5)-.5)),1.-smoothstep(.008,.035,abs(fract(vP.y*10.+.5)-.5)));base=mix(vec3(.78,.83,.87),vec3(.58,.65,.70),g*.35);}vec3 c=base*(.43+.56*d+.20*f)+vec3(.18*spec);frag=vec4(pow(clamp(c,0.,1.),vec3(.95)),1.);}";
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const un={};for(const k of ['uVP','uModel','uColor','uEye','uFloor'])un[k]=gl.getUniformLocation(prog,k);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.SCISSOR_TEST);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const norm=a=>{let n=Math.hypot(...a);return a.map(x=>x/n)};
function look(eye,center,worldup){let f=norm(sub(center,eye)),r=norm(cross(f,worldup)),u=cross(r,f);return {r,u,mat:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1])}}
function mult(a,b){let c=new Float32Array(16);for(let j=0;j<4;j++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)c[j*4+i]+=a[k*4+i]*b[j*4+k];return c}
function ortho(w,h,n=.01,f=10){return new Float32Array([2/w,0,0,0,0,2/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])}
function perspective(aspect){let f=1/Math.tan(Math.PI/8),n=.02,z=15;return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])}
 const [meta,data]=await Promise.all([read('visual.json'),read('visual.gz')])
 const m=JSON.parse(new TextDecoder().decode(meta)),a=data.buffer
 let assets
 assets=m.geoms.map(g=>{let va=gl.createVertexArray();gl.bindVertexArray(va);let vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a,g.vertex_offset,g.vertex_count*6),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);let ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(a,g.index_offset,g.index_count),gl.STATIC_DRAW);return {...g,va,vb,ib}})
 gl.bindVertexArray(null)
 status.textContent='WebGL 2  /  拖动旋转 · 滚轮缩放'
 render=(w,h,{X,R})=>{
  gl.viewport(0,0,w,h);gl.scissor(0,0,w,h);gl.clearColor(.88,.91,.93,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  const eye=[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)].map((v,i)=>center[i]+dist*v)
  gl.uniform3fv(un.uEye,eye)
  gl.uniformMatrix4fv(un.uVP,false,mult(perspective(w/h),look(eye,center,[0,0,1]).mat))
  for(const g of assets){
   const k=3*g.body,j=3*k
   const B=[R[j],R[j+3],R[j+6],0,R[j+1],R[j+4],R[j+7],0,R[j+2],R[j+5],R[j+8],0,X[k],X[k+1],X[k+2],1]
   gl.bindVertexArray(g.va);gl.uniformMatrix4fv(un.uModel,false,mult(B,g.local))
   gl.uniform4fv(un.uColor,g.rgba);gl.uniform1i(un.uFloor,g.mesh_type===0?1:0)
   gl.drawElements(gl.TRIANGLES,g.index_count,gl.UNSIGNED_INT,0)
  }
 }
}
return s=>{state=s;draw()}
}
