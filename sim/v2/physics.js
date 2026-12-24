import {criterion,canLock} from './scenarios.js'
// Fixed pelvis. Box state is never written by the controller.
const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
const smooth=x=>x*x*x*(10-15*x+6*x*x)
const mix=(a,b,t)=>a+(b-a)*t
export class Lab {
 constructor(sim){
  Object.assign(this,sim)
  this.f=new this.mj.DoubleBuffer(6)
  this.cmd=new Float64Array(55)
  this.warn=this.d.warning;this.w=Array.from({length:this.warn.size()},(_,i)=>this.warn.get(i))
  this.reset()
 }
 reset(){
  const {m,d,mj}=this
  mj.mj_resetData(m,d);mj.mj_forward(m,d)
  this.cmd.set(d.qpos.subarray(0,55))
  this.best=0;this.phase='settle';this.stop='';this.anchor=null;this.hold=0;this.steps=0;this.gripped=false;this.ready=false;this.records=[];this.seq=0
  this.observe()
 }
 observe(){
  const {d,m,mj,cfg:c}=this
  const k=c.load*3,j=k*3,X=d.xpos,R=d.xmat
  const x=X[k],y=X[k+1],z=X[k+2],gap=z-.907-.1*Math.abs(R[j+6])-.2*Math.abs(R[j+7])-.07*Math.abs(R[j+8])
  const tilt=Math.acos(clip(R[j+8],-1,1)),drift=this.anchor?Math.hypot(x-this.anchor[0],y-this.anchor[1]):0
  let table=0,peak=0,touch=0,bad='',side=[0,0],tips=[0,0],palmSide=[0,0],sideUp=[0,0],digitN=Array(10).fill(0),digitBottom=Array(10).fill(0),palmBottom=[0,0]
  const contacts=d.contact
  for(let i=0;i<d.ncon;i++){
   const a=contacts.get(i),b=a.geom1,e=a.geom2
   if(b===c.box||e===c.box){
    const g=b===c.box?e:b,name=c.geoms[g],s=name.startsWith('lh_')?0:name.startsWith('rh_')?1:-1
    mj.mj_contactForce(m,d,i,this.f)
    const f=this.f.GetView(),T=a.frame,P=a.pos,sign=e===c.box?1:-1
    const fy=sign*(T[1]*f[0]+T[4]*f[1]+T[7]*f[2]),fz=sign*(T[2]*f[0]+T[5]*f[1]+T[8]*f[2])
    const local=h=>R[j+h]*(P[0]-x)+R[j+3+h]*(P[1]-y)+R[j+6+h]*(P[2]-z)
    if(g===c.table)table+=Math.max(0,fz)
    else if(s<0)bad='箱体意外碰撞 '+name
    else{
     const v=Math.hypot(f[0],f[1],f[2]);touch+=v;peak=Math.max(peak,v)
     if(Math.abs(local(1))>.185){
      side[s]+=Math.max(0,s?fy:-fy)
      sideUp[s]+=fz
      if(name.includes('hand_base'))palmSide[s]+=Math.max(0,s?fy:-fy)
     }
     const digit=['thumb','index','middle','ring','pinky'].findIndex(d=>name.includes(d))
     if(digit>=0&&name.includes('distal'))digitN[s*5+digit]+=Math.max(0,f[0])
     if(Math.abs(local(2)+.07)<.006){
      if(name.includes('distal')){tips[s]+=Math.max(0,fz);if(digit>=0)digitBottom[s*5+digit]+=Math.max(0,fz)}
      if(name.includes('hand_base'))palmBottom[s]+=Math.max(0,fz)
     }
    }
   }else if(!((b===c.floor||e===c.floor)&&/^(ankle|foot)/.test(c.geoms[b===c.floor?e:b])))bad='碰撞 '+c.geoms[b]+' / '+c.geoms[e]
   a.delete()
  }
  contacts.delete()
  const q=d.qpos
  for(const [i,lo,hi] of c.limits)if(!(q[i]>lo-.01&&q[i]<hi+.01))bad='关节超限 '+i
  if(Math.abs(q[12])>.13||Math.abs(q[13])>.09||q[14]<-.06||q[14]>.31)bad='腰部姿态超限'
  if(!Number.isFinite(x+y+z+table+gap+tilt+touch)||this.w.some(w=>w.number))bad='数值警告'
  if(tilt>(this.anchor?.36:.52))bad='倾角超限'
  if(this.anchor&&(drift>.002||gap<-.006))bad='抬升漂移或下沉超限'
  if(!this.anchor&&(x<.345||x>.95||Math.abs(y)>.24||z<.88))bad='箱体越出任务区'
  if(peak>55)bad='单点接触力超限'
  if(this.phase==='approach'&&touch>.05)bad='提前接触'
  if(bad)this.stop=bad
  this.obs={x,y,z,table,gap,tilt,side,tips,palmSide,sideUp,digitN,digitBottom,palmBottom,fingerBottom:[digitBottom.slice(1,5).reduce((a,b)=>a+b,0),digitBottom.slice(6,10).reduce((a,b)=>a+b,0)],drift,peak}
 }
 step(){
  if(this.stop)return
  const {m,d,mj,cfg:c,cmd}=this,U=d.ctrl,Q=d.qpos,V=d.qvel
  for(const [q,a] of c.body)U[a]=clip(cmd[q],...c.ctrl[a])
  mj.mj_forward(m,d)
  const B=d.qfrc_bias
  for(const [q,,a] of c.body)U[a]=clip(B[q],...c.ctrl[a])
  for(const h of c.hands){
   let u=h.kp*(cmd[h.q]-Q[h.q])-h.kd*V[h.q]
   for(const [q,w] of h.bias)u+=w*B[q]
   U[h.a]=clip(u,...c.ctrl[h.a])
  }
  mj.mj_step(m,d);this.steps++
  // Forward state at the new time, including sensors and constraint forces.
  mj.mj_forward(m,d);this.observe()
  const o=this.obs
  this.hold=criterion(this.scenario,o,this.anchor,this.stop)?this.hold+1:0;this.best=Math.max(this.best,this.hold)
  if(this.steps%50===0||this.stop){
   this.records.push({step:this.steps,t:d.time,action:this.seq,phase:this.phase,ctrl:[...U],q:[...Q],qd:[...V],ft:[...d.sensordata],labels:o,stop:this.stop,anchor:this.anchor,held:this.hold})
  }
 }
 // Damped least squares for a world-frame wrist displacement (metres, radians).
 ik(s,delta){
  const {d,cfg:c}=this,k=c.wrists[s]*3,X=d.xpos,A=d.xaxis,P=d.xanchor
  const J=c.arms[s].map(i=>{
   const j=3*i,u=A[j],v=A[j+1],w=A[j+2],x=X[k]-P[j],y=X[k+1]-P[j+1],z=X[k+2]-P[j+2]
   return [v*z-w*y,w*x-u*z,u*y-v*x,.12*u,.12*v,.12*w]
  })
  const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0)
  const M=J.map((a,i)=>[...J.map((b,j)=>dot(a,b)+(i===j?.002:0)),dot(a,delta)])
  for(let i=0;i<7;i++){
   let p=M[i][i];for(let y=i;y<8;y++)M[i][y]/=p
   for(let j=0;j<7;j++)if(i!==j){p=M[j][i];for(let y=i;y<8;y++)M[j][y]-=p*M[i][y]}
  }
  return M.map(a=>a[7])
 }
 lock(){
  if(this.anchor||this.stop||!canLock(this.scenario,this.obs))return false
  this.anchor=[this.obs.x,this.obs.y];this.hold=0;return true
 }
 begin(a){
  const {d,cfg:c}=this,initial=this.cmd.slice(),sides=a.side==='l'?[0]:a.side==='r'?[1]:[0,1]
  if(this.anchor&&['grip','pull','approach'].includes(a.op))throw Error('已锁定抬升锚点')

  const ids=[...c.body.map(v=>v[0]),...c.hands.map(v=>v.q)]
  if(a.op==='approach'&&(!this.scenario.guide||this.steps!==7500))throw Error('从新回合开始执行接近')
  if(a.op==='pull'&&Math.min(...this.obs.side)<3)throw Error('请先建立双侧接触')
  const start=c.wrists.map(i=>Array.from(d.xpos.slice(i*3,i*3+3))),off=[0,0],filtered=[...this.obs.side],corr=[Array(7).fill(0),Array(7).fill(0)]
  const dur={settle:1.5,approach:5.15,grip:2.2,pull:2.25,hold:a.value,move:.38,move3:.6,rotate:.38,joint:.5,finger:.35,flex:.5}[a.op]
  if(!dur||dur>6||dur<0)throw Error('时长无效')
  this.phase=a.op;this.seq++;const total=Math.round(dur*5000)
  const targets=initial.slice()
  if(['move','move3','rotate'].includes(a.op))for(const s of sides){
   const delta=[0,0,0,0,0,0]
   if(a.op==='move3')for(let j=0;j<3;j++)delta[j]=a.delta[j];else delta[a.axis+(a.op==='rotate'?3:0)]=a.value*(a.op==='rotate'?.12:1)*(a.mirror&&s===0?-1:1)
   this.ik(s,delta).forEach((v,j)=>targets[c.arms[s][j]]+=clip(v,-.09,.09))
  }
  if(a.op==='joint')for(const s of sides){
   const q=c.arms[s][a.axis],lim=c.limits.find(x=>x[0]===q)
   targets[q]=clip(initial[q]+a.value,lim[1],lim[2])
  }
  if(a.op==='finger'||a.op==='flex')for(const s of sides)for(let j=0;j<6;j++){
   const h=c.hands[s*6+j]
   if(a.op==='flex')targets[h.q]=mix(...h.limits,a.value)
   else if(j===a.axis)targets[h.q]=clip(initial[h.q]+a.value,...h.limits)
  }
  return {total,advance:(i)=>{
   const t=i*.0002
   if(a.op==='approach'){
    const first=t<.65,points=c.points[first?0:1],u=smooth(clip(first?t/.65:(t-.65)/4.5,0,1))*points[0][1]
    const idx=points.findIndex(p=>p[0]+1>=u),next=points[idx],prev=points[idx-1]
    const z=prev?(u-prev[0]-1)/(next[0]-prev[0]):u
    ids.forEach((q,j)=>{this.cmd[q]=mix(prev?prev[2][j]:first?initial[q]:c.points[0].at(-1)[2][j],next[2][j],z)})
   }else if(a.op==='grip'||a.op==='pull'){
    if(i%50===0)for(const s of [0,1]){
     const pull=a.op==='pull',target=(pull?14:a.value??14)*(pull?1:clip(t/.9,0,1))
     filtered[s]=.85*filtered[s]+.15*this.obs.side[s]
     off[s]=clip(off[s]+clip(.003*(target-filtered[s]),-.018,.018)*.01,pull?-.025:-.004,pull?.025:.045)
     let delta=[0,off[s]*(s?1:-1),0,0,0,0]
     if(pull){
      delta[0]=-a.value*smooth(clip((t-.5)/.65,0,1))
      for(let k=0;k<3;k++)delta[k]=clip(start[s][k]+delta[k]-d.xpos[3*c.wrists[s]+k],-.01,.01)
     }
     this.ik(s,delta).forEach((v,j)=>{
      const q=c.arms[s][j]
      corr[s][j]=pull?clip(corr[s][j]+clip(.2*v,-.004,.004),-.35,.35):clip(v,-.15,.15)
      this.cmd[q]=initial[q]+corr[s][j]
     })
    }
   }else if(!['hold','settle'].includes(a.op)){
    const u=smooth((i+1)/total)
    for(const q of ids)this.cmd[q]=mix(initial[q],targets[q],u)
   }
   this.step()
  }}
 }
}
