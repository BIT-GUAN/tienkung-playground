// Independent fixed-base browser benchmarks; no object-state writes after reset.
export const scenarios = Object.freeze([
 {id:'grip',level:'01',name:'双侧稳定夹持',desc:'桌中央 2.2 kg，建立稳定双侧接触。',x:.68,y:0,mass:2.2,kind:'grip',target:0,guide:true},
 {id:'slide',level:'02',name:'桌面移箱 50 mm',desc:'从桌中央移向机器人，双手保持侧夹，箱体仍由桌面支撑。',x:.68,y:0,mass:2.2,kind:'slide',target:.05,guide:true},
 {id:'light-side',level:'03',name:'轻箱纯侧夹离桌',desc:'1.1 kg 箱，依靠侧面摩擦承重，不使用指端托底。',x:.68,y:0,mass:1.1,kind:'side',target:.01,guide:true},
 {id:'edge-hybrid',level:'04',name:'近桌边 · 四指托底',desc:'2.2 kg，距靠机器人一侧桌边约 10 mm；掌侧夹、指端托底。手动接近。',x:.54,y:0,mass:2.2,kind:'hybrid',target:.01,guide:false},
 {id:'center-hybrid',level:'05',name:'完整搬箱 · 中央至托底',desc:'2.2 kg，从中央自然静置连续完成移箱、翻腕、手指托底和离桌。',x:.68,y:0,mass:2.2,kind:'hybrid',target:.01,guide:true},
 {id:'offset',level:'06',name:'偏置箱 · 双手协调',desc:'2.2 kg，向左偏 20 mm；独立手臂和六指轴微调，验证泛化。手动接近。',x:.68,y:.02,mass:2.2,kind:'hybrid',target:.01,guide:false},
 {id:'heavy-side',level:'07',name:'标准箱纯侧夹离桌',desc:'2.2 kg，探索纯侧夹摩擦承重，为未来地面拾取做固定基座前置实验。',x:.68,y:0,mass:2.2,kind:'side',target:.01,guide:true},
])
export const scenario=id=>scenarios.find(s=>s.id===id)||scenarios[0]
export function scenarioXML(xml,s){
 const body=/pos="0\.68 0\.0 \.978" quat="1\.0 0\.0 0\.0 0\.0"/
 const inert=/mass="2\.2" diaginertia="0\.032926666666666674 0\.01092666666666667 0\.036666666666666674"/
 if(!body.test(xml)||!inert.test(xml))throw Error('Baseline XML changed')
 return xml.replace(body,`pos="${s.x} ${s.y} .978" quat="1.0 0.0 0.0 0.0"`).replace(inert,`mass="${s.mass}" diaginertia="${[.032926666666666674,.01092666666666667,.036666666666666674].map(x=>x*s.mass/2.2).join(' ')}"`)
}
export function criterion(s,o,anchor,stop){
 if(stop)return false
 if(s.kind==='grip')return Math.min(...o.side)>=8 && o.table>1 && o.tilt<.10 && Math.hypot(o.x-s.x,o.y-s.y)<.005
 if(s.kind==='slide')return s.x-o.x>=s.target && Math.min(...o.side)>=3 && o.table>1 && o.tilt<.15 && Math.abs(o.y-s.y)<.015
 const clear=anchor && o.gap>.010 && o.table<.25 && o.drift<=.002
 if(s.kind==='side')return !!clear&&Math.min(...o.side)>3&&Math.min(...o.sideUp)>1&&o.sideUp.reduce((a,b)=>a+b,0)>.80*s.mass*9.81&&Math.max(...o.tips)<1&&Math.max(...o.palmBottom)<.25
 return !!clear&&Math.min(...o.fingerBottom)>1&&Math.min(...o.palmSide)>1&&Math.max(...o.palmBottom)<.25
}
export function canLock(s,o){return s.kind==='side'?Math.min(...o.side)>3:s.kind==='hybrid'?Math.min(...o.fingerBottom)>1&&Math.min(...o.palmSide)>1&&Math.max(...o.palmBottom)<.25:false}
