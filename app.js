'use strict'
const el=id=>document.getElementById(id)
const tasks={
 move:['侧夹移箱','移动 92.90 mm','定位通过','从稳定侧夹开始。第一次拉动未达到 50 mm，双手松开、回位后再次夹持。','侧向接触力 · N','橙线为左手，绿线为右手。重夹时两手会短暂卸力。','查看重新夹持',23],
 side:['移箱后抬腕','未建立托底','未通过','从上一段的末帧恢复。直接抬高手腕，观察箱体是否随手上升。','桌面反力 · N','手腕上升，箱体仍压在桌上。远端底部支撑为零。','查看抬腕末帧',60],
 lift:['桌角托底','峰值 21.12 mm','保护停止','独立桌角试验，从已有托底姿态接续。观察抬升时箱底间隙和平面漂移。','最低间隙 · mm','虚线为 10 mm。峰值帧漂移达到 2.0021 mm，超过 2 mm 上限，整段未通过。','查看保护触发帧',50]
}
let samples,rows,kind,i=0,timer,rate=1
function text(id,s){el(id).textContent=s}
function seek(n){
 i=Math.max(0,Math.min(n,rows.length-1))
 const [t,x,f,l,r,y]=rows[i],moving=kind==='move'
 el('photo').src='./media/'+kind+i+'.jpg'
 el('seek').value=i
 text('clock',t.toFixed(2)+' / '+rows.at(-1)[0].toFixed(2)+' s')
 text('caption',moving?(t<.5?'双手侧夹':t<2.25?'第一次拉动':t<4.5?'松开 · 回位 · 重夹':t<5?'保持':'第二次拉动'):kind==='side'?'直接抬腕 · 仍有桌面支撑':i===rows.length-1?'漂移保护触发':'桌角托底 · 抬升')
 el('metrics').innerHTML=[[moving?'净位移':'最低间隙',x.toFixed(2),'mm'],['桌面反力',f.toFixed(2),'N'],[moving?'左右侧力':'左右指端托力',l.toFixed(1)+' / '+r.toFixed(1),'N'],[moving?'当前横漂':'平面漂移',y.toFixed(4),'mm']].map(([a,b,c])=>'<div><small>'+a+'</small><b>'+b+' <i>'+c+'</i></b></div>').join('')
 el('cursor').setAttribute('transform','translate('+(30+340*t/rows.at(-1)[0])+' 0)')
}
function pause(){clearTimeout(timer);timer=null;text('play','▶');el('play').ariaLabel='播放'}
function start(){
 if(i===rows.length-1)seek(0)
 text('play','Ⅱ');el('play').ariaLabel='暂停'
 function tick(){if(i===rows.length-1)return pause();timer=setTimeout(()=>{seek(i+1);tick()},1000*(rows[i+1][0]-rows[i][0])/rate)}
 tick()
}
function select(k){
 pause();kind=k;rows=samples[k];el('seek').max=rows.length-1
 const [name,,status,desc,axis,note,focus]=tasks[k]
 text('title',name);text('description',desc);text('axis',axis);text('note',note);text('focus',focus);text('status',status)
 el('status').className=k==='move'?'ok':''
 document.querySelectorAll('#tasks button').forEach(b=>{b.classList.toggle('selected',b.dataset.key===k);b.setAttribute('aria-pressed',b.dataset.key===k)})
 let cols=k==='move'?[3,4]:[k==='side'?2:1],max=5*Math.ceil(Math.max(...rows.flatMap(r=>cols.map(j=>r[j])))/5)
 const Y=x=>75-x*65/max
 el('chart').innerHTML=[0,max/2,max].map(x=>'<path d="M30 '+Y(x)+'H370" stroke="#ddd"/><text x="0" y="'+(Y(x)+4)+'" font-size="11">'+x+'</text>').join('')+(k==='lift'?'<path d="M30 '+Y(10)+' H370" stroke="#888" stroke-dasharray="4 2"/>':'')+cols.map((j,n)=>'<polyline fill="none" stroke="'+(n?'#098772':'#ee6422')+'" stroke-width="2" points="'+rows.map(r=>[30+340*r[0]/rows.at(-1)[0],Y(r[j])].join(',')).join(' ')+'"/>').join('')+'<path id="cursor" stroke="#202321" d="M0 3V84"/>'
 seek(k==='lift'?Math.floor(rows.length*.84):0)
 rows.forEach((_,n)=>{let img=new Image();img.src='./media/'+k+n+'.jpg'})
}
function jump(n){pause();seek(n)}
el('play').onclick=()=>timer?pause():start()
el('prev').onclick=()=>jump(i-1);el('next').onclick=()=>jump(i+1)
el('seek').oninput=e=>jump(+e.target.value)
el('focus').onclick=()=>jump(tasks[kind][7])
el('chart').onclick=e=>{let b=el('chart').getBoundingClientRect();jump(Math.round(((e.clientX-b.left)*380/b.width-30)/340*(rows.length-1)))}
el('rate').onclick=()=>{rate=rate===1?2:rate===2?0.5:1;text('rate',rate+'×')}
el('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.querySelector('.viewer').requestFullscreen()
const local=location.origin==='http://127.0.0.1:8898'
function mount(port){
 if(!local)return
 const id='sim'+port
 if(!el(id)){
  const f=document.createElement('iframe');f.id=id;f.title='本机实验 '+port;f.src='http://127.0.0.1:'+port+'/';f.allowFullscreen=true;el('panes').append(f)
 }
 document.querySelectorAll('iframe').forEach(f=>f.hidden=f.id!==id)
 document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('selected',b.dataset.port===String(port)))
}
if(local){
 el('remote').hidden=true;el('workbench').hidden=false
 for(const [port,label] of [[8896,'01 双手移箱'],[8897,'02 托底与离桌'],[8775,'03 Skydive 操作台']]){
  const b=document.createElement('button');b.textContent=label;b.dataset.port=port;b.onclick=()=>mount(port);el('modes').append(b)
 }
 el('prompt').value='在本机 http://127.0.0.1:8775/ 操作。'+el('prompt').value
}
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('prompt').value);text('copy','任务已复制')}catch{el('prompt').select();text('copy','按 Ctrl+C 复制')}}
function route(){
 pause()
 const k=location.hash.slice(1),page=['practice','agent','local'].includes(k)?k:'review'
 for(const p of ['review','practice','agent','local'])el(p+'Page').hidden=page!==p
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+(page==='review'?'move':page)))
 if(page==='review'&&samples)select(Object.hasOwn(tasks,k)?k:'move')
 if(page==='local'&&local&&!el('panes').children.length)mount(8896)
}
for(const [k,[title,stat]] of Object.entries(tasks)){
 const b=document.createElement('button');b.dataset.key=k;b.innerHTML='<img alt="" src="./media/'+k+(k==='lift'?42:0)+'.jpg"><span>'+title+'<small>'+stat+'</small></span>'
 b.onclick=()=>location.hash=k;el('tasks').append(b)
}
window.addEventListener('hashchange',route);route()
fetch('./media/frames.json').then(r=>r.json()).then(data=>{samples=data;route()}).catch(()=>text('description','未能加载轨迹，请通过站点链接访问。'))

if(location.port==="8898") document.querySelectorAll("a[href='./sim/']").forEach(a=>a.href="https://bit-guan.github.io/tienkung-playground/sim/")
