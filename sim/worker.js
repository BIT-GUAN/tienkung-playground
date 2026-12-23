import {read} from './read.js'
import {load} from './load.js'
import {Lab} from './physics.js'
let lab,busy=false,episode,actions
function send(message=''){
 const {d,obs,phase,steps,stop,anchor,hold,cfg}=lab
 postMessage({message,episode,phase,steps,busy,stop,anchor,hold,obs,X:d.xpos.slice(),R:d.xmat.slice(),parents:lab.m.body_parentid.slice(),ft:d.sensordata.slice(),hands:cfg.hands.map(h=>d.qpos[h.q])})
}
async function run(a){
 if(a.op==='abort'){if(busy)lab.stop='手动终止';return}
 if(busy)return
 if(a.op==='save'){
  postMessage({save:{format:'TK-Web-1',episode,engine:lab.mj.mj_versionString(),dt:.0002,actions,records:lab.records,stop:lab.stop,privileged:true}})
  return
 }
 if(a.op==='reset'){
  lab.reset();episode=crypto.randomUUID();actions=[];a={op:'settle'}
 }
 if(lab.stop)return send()
 if(lab.steps>300000)return send('已达回合时长上限，请导出并新建')
 if(a.op==='lock'){
  if(!lab.lock())return send('需双手远端托底各超过 1 N，且每回合只可锁定一次')
  actions.push({...a,step:lab.steps});return send('锚点已锁定')
 }
 busy=true
 let msg=''
 try{
  for(const cmd of a.op==='demo'?[{op:'approach'},{op:'grip'},{op:'pull',value:.08}]:[a]){
   const {total,advance}=lab.begin(cmd)
   actions.push({...cmd,step:lab.steps,id:lab.seq})
   send()
   for(let i=0;i<total&&!lab.stop;){
    const end=Math.min(total,i+100)
    while(i<end&&!lab.stop)advance(i++)
    send()
    await new Promise(r=>setTimeout(r,0))
   }
   if(lab.stop)break
  }
 }catch(e){msg=e.message}
 busy=false;send(msg)
}
try{
 lab=new Lab(await load(read))
 onmessage=e=>run(e.data).catch(e=>postMessage({error:e.message}))
 await run({op:'reset'})
}catch(e){postMessage({error:e.message})}
