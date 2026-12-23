// Two-dimensional quasi-static illustration. No measured trajectory data.
(()=>{
 const $=id=>document.getElementById(id),ctx=$('sandbox').getContext('2d')
 let x=0,z=0,hook=false,last=0,timer
 const weight=2.2*9.81,mu=.52
 function rect(x,y,w,h,color,r=0){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
 function label(s,x,y,size=18,color='#f0f3f5'){ctx.fillStyle=color;ctx.font=size+'px "Microsoft YaHei", sans-serif';ctx.fillText(s,x,y)}
 function line(ax,ay,bx,by,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()}
 function render(){
  const n=+$('force').value,travel=+$('travel').value,h=+$('height').value
  const drag=2*mu*n>=mu*weight
  if(!hook&&drag&&h===0)x=Math.max(0,Math.min(180,x+travel-last))
  last=travel
  z=hook?h:0
  $('forceOut').value=n+' N';$('travelOut').value=travel+' mm';$('heightOut').value=h+' mm'
  $('hook').textContent=hook?'收回手指':'卷指托底';$('hook').disabled=hook?h>0:!(x>=170&&h===0&&drag)
  $('travel').disabled=hook||h>0
  $('feedback').textContent=hook?(z>10?'已完成示意抬升。真实机器人还需验证漂移与连续承重。':'已建立理想支撑，移动最后一个滑块。'):h>0?'手腕升高，摩擦力不足以抬起箱子。先降回桌面。':!drag?'夹力不足。提高到每手 11 N 以上再向桌边移动。':x<170?(travel===180?'滑块已到头。先松开，回位，再夹持移动。':'保持夹力，将箱子移到桌边，让底面露出至少 20 mm。'):'可以卷指托底了。'
  rect(0,0,920,590,'#111a21')
  for(let j=0;j<920;j+=35)line(j,0,j,590,'#1b2630',1)
  for(let j=0;j<590;j+=35)line(0,j,920,j,'#1b2630',1)
  label('SIDE VIEW   /   简化剖面',34,47,17,'#acbac4')
  label('移箱  '+x+' mm       离桌  '+z+' mm',585,47,19)
  const left=450-2*x,top=405-2*z,arm=405-2*h
  rect(150,405,770,33,'#8498a3',3);rect(186,438,66,160,'#394d5a');rect(805,438,66,160,'#394d5a')
  line(150,94,150,405,'#88bbac',2);label('桌边',102,107,16,'#9ad1c3')
  rect(left,top-224,400,224,'#e87e33',6);rect(left+164,top-224,72,224,'#f6ac62')
  label('2.2 kg',left+29,top-174,26,'#412820')
  let px=left+15
  line(12,arm-145,px-36,arm-56,'#b4c4ce',40);rect(px-40,arm-110,54,115,'#4a6573',12)
  for(let j=0;j<4;j++)rect(px-10,arm-96+23*j,hook?52:87,17,'#d7e8eb',7)
  if(hook){rect(left-10,arm,64,13,'#65e5c2',6);label('承托',left-15,arm+41,17,'#7aeccc')}
  label('每手 '+n+' N',30,522,21)
  label('可用摩擦力 '+(2*mu*n).toFixed(1)+' N',278,522,21)
  label('重力 '+weight.toFixed(1)+' N',680,522,21)
  label('理想化接触示意 · 不模拟手指关节、倾覆或真实摩擦变化',30,563,16,'#a1b5c1')
 }
 function reset(){clearInterval(timer);hook=false;x=z=last=0;for(const id of ['height','travel','force'])$(id).value=0;render()}
 for(const id of ['height','travel','force'])$(id).oninput=()=>{clearInterval(timer);render()}
 $('hook').onclick=()=>{clearInterval(timer);hook=!hook;render()}
 $('reset').onclick=reset
 $('demo').onclick=()=>{reset();let i=0;timer=setInterval(()=>{i++;if(i<=14)$('force').value=i;else if(i<=59)$('travel').value=4*(i-14);else if(i===65)hook=true;else if(i>70)$('height').value=(i-70)*2;render();if(i>=100)clearInterval(timer)},45)}
 reset()
})()
