import {read} from '../read.js'
import {load} from '../load.js'
import {Lab} from './physics.js'
import {scenario,scenarioXML,canLock} from './scenarios.js'
const sc=scenario(new URL(location.href).searchParams.get('scenario'))
const modifiedRead=async name=>name==='robot.xml'?new TextEncoder().encode(scenarioXML(new TextDecoder().decode(await read(name)),sc)):read(name)
let lab,busy=false,episode,actions
function send(message=''){
 const {d,obs,phase,steps,stop,anchor,hold,best,cfg}=lab
 postMessage({message,episode,scenario:sc,phase,steps,busy,stop,anchor,hold,best,obs,X:d.xpos.slice(),R:d.xmat.slice(),parents:lab.m.body_parentid.slice(),ft:d.sensordata.slice(),hands:cfg.hands.map(h=>d.qpos[h.q]),arm:cfg.arms.map(ids=>ids.map(i=>d.qpos[i])),canLock:canLock(sc,obs)})
}
function valid(a){
 const op=a.op,finite=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi,axis=(x,hi)=>Number.isInteger(x)&&x>=0&&x<=hi
 if(!['reset','abort','save','lock','demo','settle','approach','grip','pull','hold','move','move3','rotate','joint','finger','flex'].includes(op))return false
 if(['move','rotate','joint','finger','flex','move3'].includes(op)&&!['both','l','r'].includes(a.side))return false
 if(op==='grip')return finite(a.value,8,24)
 if(op==='pull')return finite(a.value,.005,.08)
 if(op==='hold')return finite(a.value,.1,2)
 if(op==='move3')return Array.isArray(a.delta)&&a.delta.length===3&&a.delta.every(x=>finite(x,-.02,.02))&&Math.hypot(...a.delta)<=.020001
 if(op==='move')return axis(a.axis,2)&&finite(a.value,-.02,.02)
 if(op==='rotate')return axis(a.axis,2)&&finite(a.value,-.11,.11)
 if(op==='joint')return axis(a.axis,6)&&finite(a.value,-.11,.11)
 if(op==='finger')return axis(a.axis,5)&&finite(a.value,-.11,.11)
 if(op==='flex')return finite(a.value,0,1)
 return true
}
async function run(a){
 if(!valid(a))return send('无效控制请求')
 if(a.op==='abort'){if(busy)lab.stop='手动终止';return}
 if(busy)return
 if(a.op==='save'){
  postMessage({save:{format:'TK-Web-2',episode,scenario:sc,engine:lab.mj.mj_versionString(),dt:.0002,actions,records:lab.records,stop:lab.stop,privileged:true,summary:{candidate:!lab.stop&&lab.hold>=2501,bestSeconds:lab.best/5000,terminalSeconds:lab.hold/5000,terminal:lab.obs},touch:'virtual distal normal contact sums; not physical O6 taxels'}});return
 }
 if(a.op==='reset'){lab.reset();episode=crypto.randomUUID();actions=[];a={op:'settle'}}
 if(lab.stop)return send()
 if(lab.steps>=300000)return send('已达回合时长上限，请导出并新建')
 if(a.op==='lock'){
  if(!lab.lock())return send('当前场景夹持 / 托底条件未满足，或已经锁定')
  actions.push({...a,step:lab.steps});return send('锚点已锁定')
 }
 if(a.op==='demo'&&!sc.guide)return send('偏置/近边场景仅支持手动接近')
 busy=true;let msg=''
 try{
  for(const cmd of a.op==='demo'?[{op:'approach'},{op:'grip',value:14},{op:'pull',value:.08}]:[a]){
   const {total,advance}=lab.begin(cmd)
   actions.push({...cmd,step:lab.steps,id:lab.seq})
   send()
   for(let i=0;i<total&&!lab.stop&&lab.steps<300000;){
    const end=Math.min(total,i+150)
    while(i<end&&!lab.stop&&lab.steps<300000)advance(i++)
    send();await new Promise(r=>setTimeout(r,0))
   }
   if(lab.stop||lab.steps>=300000)break
  }
 }catch(e){msg=e.message}
 busy=false;send(msg)
}
try{
 const sim=await load(modifiedRead);sim.scenario=sc
 lab=new Lab(sim);onmessage=e=>run(e.data).catch(e=>postMessage({error:e.message}));await run({op:'reset'})
}catch(e){postMessage({error:e.message})}
