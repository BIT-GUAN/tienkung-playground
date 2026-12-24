import {view} from './view.js'
import {scenarios,scenario} from './scenarios.js'
const $=id=>document.getElementById(id)
const sc=scenario(new URL(location.href).searchParams.get('scenario'))
let frame,draw,loading=true,saved=false,exportURL=null
function clearExport(){if(exportURL)URL.revokeObjectURL(exportURL);exportURL=null;$("download").hidden=true;saved=false}
const phases={settle:'自然静置',approach:'接近',grip:'侧夹',pull:'拉箱',move:'移腕',move3:'拖动移腕',rotate:'翻腕',joint:'手臂关节',finger:'调指',flex:'调指',hold:'保持'}
const gateText={grip:'0.5 s：双侧各≥8 N，箱体仍受桌面支撑、近水平、相对初始位置≤5 mm。',slide:'0.5 s：净移≥50 mm，侧力各≥3 N，桌面仍有支撑，横向偏移<15 mm。',hybrid:'锁定前：双掌侧向夹力各>1 N、双手非拇指远端底托各>1 N、掌底承重各<0.25 N。锁定后：连续0.5 s 全箱最低间隙>10 mm、桌反力<0.25 N、上述双手接触及漂移≤2 mm。',side:'锁定前双侧接触>3 N；离桌后持续0.5 s，最低间隙>10 mm、桌反力<0.25 N、双侧摩擦向上承载>80% 重力、双手各>1 N向上侧力、无显著底托、漂移≤2 mm。'}
$('sceneName').textContent=sc.level+' · '+sc.name;$('sceneDesc').textContent=sc.desc+' | 固定骨盆 · μ=.52 · '+sc.mass+' kg'
$('gateText').textContent=gateText[sc.kind]
const go=id=>{if(id===sc.id||loading)return;if(!saved&&frame?.steps>7500&&!confirm('尚未导出当前回合，确定切换？'))return;location.search='?scenario='+encodeURIComponent(id)}
for(const s of scenarios){const option=document.createElement('option');option.value=s.id;option.textContent=s.level+' '+s.name;$('scenario').append(option);const b=document.createElement('button');b.textContent=s.level+' '+s.name;b.className=s.id===sc.id?'active':'';b.onclick=()=>go(s.id);$('scenarioCards').append(b)}
$('scenario').value=sc.id;$('scenario').onchange=e=>go(e.target.value)
const url=new URL('worker.js',import.meta.url);url.searchParams.set('scenario',sc.id)
const worker=new Worker(url,{type:'module'}),post=a=>worker.postMessage(a)
const fail=e=>{$('status').textContent='载入失败';$('msg').textContent=e.message||String(e);loading=false}
worker.onerror=fail
view(document.querySelector('canvas'),$('gpu')).then(fn=>{draw=fn;if(frame)draw(frame)}).catch(e=>{$('gpu').textContent='3D 加载失败 '+e.message})
const controls=[]
function bind(b,action){controls.push(b);b.disabled=true;b.onclick=()=>dispatch(action())}
function dispatch(a){if(loading||frame?.stop)return;loading=true;clearExport();controls.forEach(b=>b.disabled=true);post(a)}
const side=()=>$('side').value,rad=()=>Number($('size').value)*Math.PI/180
for(const b of document.querySelectorAll('[data-op]'))bind(b,()=>({op:b.dataset.op,value:b.dataset.op==='pull'?Number($('pullMM').value)/1000:b.dataset.op==='grip'?Number($('gripN').value):1}))
for(const [i,pair] of ['向内拉 向外推','右移 左移','下移 上移','滚转− 滚转+','俯仰− 俯仰+','偏航− 偏航+','张开 夹紧'].entries())pair.split(' ').forEach((label,j)=>{const b=document.createElement('button');b.textContent=label;$('axes').append(b);bind(b,()=>{const rot=i>=3&&i<6;return {op:rot?'rotate':'move',axis:i===6?1:i%3,mirror:i===6,side:i===6?'both':side(),value:(j?1:-1)*(rot?rad():Number($('size').value)/1000)}})})
for(const b of document.querySelectorAll('[data-f]'))bind(b,()=>({op:'finger',axis:$('digit').selectedIndex,value:+b.dataset.f*rad(),side:side()}))
for(const b of document.querySelectorAll('[data-j]'))bind(b,()=>({op:'joint',axis:$('armAxis').selectedIndex,value:+b.dataset.j*rad(),side:side()}))
for(const b of document.querySelectorAll('[data-flex]'))bind(b,()=>({op:'flex',value:+b.dataset.flex,side:side()}))
const pad=$('dragPad');let start
pad.onpointerdown=e=>{if(loading||frame?.stop)return;start=[e.clientX,e.clientY];pad.setPointerCapture(e.pointerId)}
pad.onpointermove=e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];$('dragDot').style.transform='translate(calc(-50% + '+Math.max(-60,Math.min(60,dx))+'px),calc(-50% + '+Math.max(-35,Math.min(35,dy))+'px))'}
pad.onpointercancel=()=>{start=null;$('dragDot').style.transform='translate(-50%,-50%)'}
pad.onpointerup=e=>{if(!start)return;let x=(e.clientX-start[0])*.00020,y=(start[1]-e.clientY)*.00020;start=null;$('dragDot').style.transform='translate(-50%,-50%)';const k=Math.min(1,.02/Math.max(.000001,Math.hypot(x,y)));x*=k;y*=k;if(Math.hypot(x,y)>.0005)dispatch({op:'move3',side:side(),delta:$('plane').value==='xz'?[x,0,y]:[x,y,0]})}
$('reset').onclick=()=>{if(!loading&&(saved||frame.steps<=7500||confirm('创建独立新回合？未导出的记录将丢失。'))){loading=true;clearExport();post({op:'reset'})}}
$('save').onclick=()=>post({op:'save'});$('abort').onclick=()=>post({op:'abort'})
$('task').value='仅通过当前 SkyDive V2 页面可见控件操作。场景：'+sc.name+'。'+sc.desc+' 目标：'+gateText[sc.kind]+' 最多3回合或10分钟。每个步骤观察实际受力、腕力、十指虚拟接触、位移及保护。禁止改写状态、使用接口或重放成功状态。触发保护即结束，导出 JSON，下一回合只改一个策略因素。固定基座仿真探索，不是实机验证。'
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('task').value);$('copy').textContent='已复制'}catch{$('task').select();$('copy').textContent='请按 Ctrl+C'}}
function angle(){if(!frame)return;const deg=x=>(x*180/Math.PI).toFixed(1)+'°';$('angle').textContent='指轴实测 左/右 '+[$('digit').selectedIndex,$('digit').selectedIndex+6].map(i=>deg(frame.hands[i])).join(' / ');$('armAngle').textContent='关节实测 左/右 '+frame.arm.map(a=>deg(a[$('armAxis').selectedIndex])).join(' / ')}
$('digit').onchange=$('armAxis').onchange=angle
let lastUi=0
worker.onmessage=({data:s})=>{
 if(s.error)return fail(Error(s.error))
 if(s.save){clearExport();const a=$('download');a.download='TK-V2-'+sc.id+'-'+s.save.episode+'.json';exportURL=URL.createObjectURL(new Blob([JSON.stringify(s.save)],{type:'application/json'}));a.href=exportURL;a.hidden=false;a.onclick=()=>{saved=true;$('msg').textContent='已请求下载，检查浏览器下载列表。'};$('msg').textContent='已生成 JSON · '+s.save.records.length+' 个样本，点击绿色下载链接。';return}
 if(!frame||frame.episode!==s.episode)saved=false
 frame=s;draw?.(s);loading=s.busy
 if(s.busy&&performance.now()-lastUi<100)return;lastUi=performance.now();angle()
 const o=s.obs,mm=n=>(n*1000).toFixed(2),pair=v=>v.map(x=>x.toFixed(2)).join(' / '),candidate=!s.stop&&!s.busy&&s.hold>=2501
 $('status').textContent=s.stop?'保护停止':(s.busy?'▶  ':'Ⅱ  ')+(phases[s.phase]||s.phase)+(s.busy?'':' · 已暂停')
 $('clock').textContent=(s.steps/5000).toFixed(2)+' s'
 $('msg').className=s.stop||s.message?'warn':''
 $('msg').textContent=s.stop||s.message||(s.busy?'真实物理求解中，请等待…':candidate?'候选通过，导出后离线复核。':s.anchor?'锚点已锁定。小步上移并检查漂移。':'根据实际反馈选择下一步。')
 $('gate').textContent=(s.stop?'失败':'末段候选 '+(candidate?'达标':'未达标'))+' · 连续 '+(Math.max(0,s.hold-1)/5000).toFixed(3)+' s · 历史最长 '+(Math.max(0,s.best-1)/5000).toFixed(3)+' s';$('gate').className='gate'+(candidate?' pass':'')
 const stats=[['向内净移 · mm',mm(sc.x-o.x)],['最低间隙 · mm',mm(o.gap)],['桌面反力 · N',o.table.toFixed(2)],['倾角 · °',(o.tilt*180/Math.PI).toFixed(2)],['侧夹 左 / 右 · N',pair(o.side)],['非拇指底托 左 / 右 · N',pair(o.fingerBottom)],['掌底承重 左 / 右 · N',pair(o.palmBottom)],['掌侧力 左 / 右 · N',pair(o.palmSide)],['侧面向上力 左 / 右 · N',pair(o.sideUp)],['锚点漂移 · mm',s.anchor?mm(o.drift):'—'],['最大单点力 · N',o.peak.toFixed(2)]]
 $('stats').innerHTML=stats.map(([k,v])=>'<div><span>'+k+'</span><output>'+v+'</output></div>').join('')
 $('ft').innerHTML=['左','右'].map((v,i)=>'<tr><th>'+v+'</th>'+Array.from(s.ft.slice(i*6,i*6+6),x=>'<td>'+x.toFixed(2)+'</td>').join('')+'</tr>').join('')
 $('digits').innerHTML=o.digitN.map((v,i)=>'<div class="digit"><small>'+ (i<5?'左':'右')+['拇','食','中','环','小'][i%5]+'</small><output>'+v.toFixed(2)+'</output><span>底托 '+o.digitBottom[i].toFixed(2)+' N</span><meter min="0" max="10" value="'+Math.min(10,v)+'"></meter></div>').join('')
 for(const b of controls){const op=b.dataset.op;b.disabled=!!(s.busy||s.stop||(!sc.guide||s.steps!==7500)&&['approach','demo'].includes(op)||(s.anchor&&['grip','pull','lock','approach','demo'].includes(op))||(op==='pull'&&Math.min(...o.side)<3)||(op==='lock'&&!s.canLock))}
 $('save').disabled=$('reset').disabled=s.busy;$('abort').disabled=!s.busy;$('scenario').disabled=s.busy;document.querySelectorAll('#scenarioCards button').forEach(b=>b.disabled=s.busy)
}
