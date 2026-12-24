import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {load} from '../load.js'
import {Lab} from './physics.js'
import {scenarios,scenarioXML,criterion} from './scenarios.js'
const raw=n=>{const b=readFileSync(new URL('../'+n,import.meta.url));return new Uint8Array(n.endsWith('.gz')?gunzipSync(b):b)}
for(const s of scenarios){
 const read=async n=>n==='robot.xml'?new TextEncoder().encode(scenarioXML(new TextDecoder().decode(raw(n)),s)):raw(n)
 const lab=new Lab({...await load(read,{wasmBinary:raw('mujoco.wasm')}),scenario:s})
 assert(Math.abs(lab.obs.x-s.x)<1e-9);assert(Math.abs(lab.obs.y-s.y)<1e-9)
 assert(Math.abs(lab.m.body_mass[lab.cfg.load]-s.mass)<1e-9)
 const a=lab.begin({op:'settle'})
 for(let i=0;i<a.total&&!lab.stop;i++)a.advance(i)
 assert.equal(lab.stop,'');assert.equal(lab.steps,7500);assert(lab.obs.table>0);assert.equal(lab.hold,0);assert.equal(lab.obs.digitN.length,10);assert(!lab.lock())
 console.log(s.id,JSON.stringify({x:lab.obs.x,y:lab.obs.y,table:lab.obs.table,gap:lab.obs.gap,mass:lab.m.body_mass[lab.cfg.load],steps:lab.steps}))
 if(s.id==='grip'){
  for(const cmd of [{op:'approach'},{op:'grip',value:14},{op:'hold',value:.6}]){
   const act=lab.begin(cmd);for(let i=0;i<act.total&&!lab.stop;i++)act.advance(i)
   console.log('grip smoke',cmd.op,lab.stop,lab.hold,lab.obs.side)
   if(lab.stop)break
  }
 }
 lab.f.delete();lab.d.delete();lab.m.delete()
}
const o={x:.68,y:0,side:[14,14],tips:[2,2],fingerBottom:[2,2],palmBottom:[0,0],palmSide:[2,2],sideUp:[12,12],gap:.02,table:0,drift:.001,tilt:0}
assert(criterion(scenarios[4],o,[0,0],''));assert(!criterion(scenarios[4],o,[0,0],'guard'));assert(!criterion(scenarios[4],{...o,palmSide:[0,2]},[0,0],''))
assert(!criterion(scenarios[6],o,[0,0],''));assert(criterion(scenarios[6],{...o,tips:[0,0]},[0,0],''))
console.log('PASS: 7 actual scene initializations; negative scoring checks')
