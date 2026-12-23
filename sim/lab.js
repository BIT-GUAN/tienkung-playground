import {view} from './view.js?v=hd2'
const $=id=>document.getElementById(id),post=a=>worker.postMessage(a)
const phases={settle:'自然静置',approach:'双手接近',grip:'侧夹',pull:'拉箱',move:'移腕',rotate:'翻腕',finger:'调指',hold:'保持'}
let frame,draw,loading=false
const fail=e=>{$('status').textContent='载入失败';$('msg').textContent=e.message||String(e)}
const worker=new Worker(new URL('worker.js',import.meta.url),{type:'module'})
worker.onerror=fail
view(document.querySelector('canvas'),$('gpu')).then(fn=>{draw=fn;if(frame)draw(frame)}).catch(e=>{$('gpu').textContent='3D 加载失败 '+e.message})
const controls=[]
function bind(b,action){
 controls.push(b);b.disabled=true
 b.onclick=()=>{if(loading)return;loading=true;controls.forEach(x=>x.disabled=true);post(action())}
}
for(const b of document.querySelectorAll('[data-op]'))bind(b,()=>({op:b.dataset.op,value:b.dataset.op==='pull'?.08:1}))
for(const [i,pair] of ['向内拉 向外推','右移 左移','下移 上移','滚转− 滚转+','俯仰− 俯仰+','偏航− 偏航+','张开 夹紧'].entries()){
 pair.split(' ').forEach((label,j)=>{
  const b=document.createElement('button');b.textContent=label;$('axes').append(b)
  bind(b,()=>{const rot=i>=3&&i<6
   return {op:rot?'rotate':'move',axis:i===6?1:i%3,mirror:i===6,side:i===6?'both':$('side').value,value:(j?1:-1)*Number($('size').value)*(rot?Math.PI/180:.001)}
  })
 })
}
for(const b of document.querySelectorAll('[data-f]'))bind(b,()=>({op:'finger',axis:$('digit').selectedIndex,value:+b.dataset.f*Number($('size').value)*Math.PI/180,side:$('side').value}))
$('reset').onclick=()=>{if(frame.steps<=7500||confirm('新回合会清空本回合记录，继续吗？'))post({op:'reset'})}
$('save').onclick=()=>post({op:'save'})
$('abort').onclick=()=>post({op:'abort'})
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('task').value);$('copy').textContent='已复制'}catch{$('task').select();$('copy').textContent='请按 Ctrl+C'}}
function angle(){
 if(!frame)return
 const i=$('digit').selectedIndex
 $('angle').textContent='实测角度　左 / 右　'+[i,i+6].map(j=>(frame.hands[j]*180/Math.PI).toFixed(1)+'°').join(' / ')+'　夹距按钮始终控制双手'
}
$('digit').onchange=angle
worker.onmessage=({data:s})=>{
 if(s.error)return fail(Error(s.error))
 if(s.save){
  const a=document.createElement('a');a.download='TK-'+s.save.episode+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(s.save)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return
 }
 frame=s;draw?.(s);angle();loading=s.busy
 const o=s.obs,mm=n=>(n*1000).toFixed(2),pair=v=>v.map(x=>x.toFixed(2)).join(' / ')
 $('status').textContent=s.stop?'保护停止':(s.busy?'▶  ':'Ⅱ  ')+phases[s.phase]+(s.busy?'':' · 已暂停')
 $('clock').textContent=(s.steps/5000).toFixed(2)+' s'
 $('msg').className=s.stop||s.message?'warn':''
 $('msg').textContent=s.stop||s.message||(s.busy?'物理计算中，等待动作结束…':s.hold>=2501?'满足当前连续窗口，需离线复核完整回合':s.anchor?'锚点已锁定，小步上移并检查漂移。':s.steps===7500?'静置完成。点击橙色按钮，观察双手接近与拉箱。':'观察实测结果，选择下一步。未锁定抬升锚点。')
 const stats=[['向内净移 · mm',mm(.68-o.x)],['最低间隙 · mm',mm(o.gap)],['桌面反力 · N',o.table.toFixed(2)],['倾角 · °',(o.tilt*180/Math.PI).toFixed(2)],['侧夹 左 / 右 · N',pair(o.side)],['托底 左 / 右 · N',pair(o.tips)],['锚点漂移 · mm',s.anchor?mm(o.drift):'—'],['连续达标 · s',(Math.max(0,s.hold-1)/5000).toFixed(3)]]
 $('stats').innerHTML=stats.map(([k,v])=>'<div><span>'+k+'</span><output>'+v+'</output></div>').join('')
 $('ft').innerHTML=['左','右'].map((v,i)=>'<tr><th>'+v+'</th>'+Array.from(s.ft.slice(i*6,i*6+6),x=>'<td>'+x.toFixed(2)+'</td>').join('')+'</tr>').join('')
 for(const b of controls){
  const op=b.dataset.op
  b.disabled=!!(s.busy||s.stop||(s.steps!==7500&&['approach','demo'].includes(op))||(s.anchor&&['grip','pull','lock'].includes(op))||(op==='pull'&&Math.min(...o.side)<3)||(op==='lock'&&Math.min(...o.tips)<=1))
 }
 $('save').disabled=$('reset').disabled=s.busy;$('abort').disabled=!s.busy
}

