import init from './mujoco.js'
export async function load(read,options={}){
 const [mj,raw,xml,data]=await Promise.all([init(options),read('model.json'),read('robot.xml'),read('physics.gz')])
 const dec=new TextDecoder(),cfg=JSON.parse(dec.decode(raw))
 const v=new mj.MjVFS()
 for(const [n,i,len] of cfg.files)v.addBuffer(n,data.slice(i,i+len))
 const m=mj.MjModel.from_xml_string(dec.decode(xml),v);v.delete()
 const d=new mj.MjData(m)
 if(m.nq!==62||m.nv!==61||m.nmesh!==61||m.nu!==74||m.neq!==12||m.nexclude!==8||m.nsensordata!==12||m.opt.timestep!==.0002||m.opt.impratio!==1||m.opt.noslip_iterations!==0||m.geom_friction[3*cfg.box]!==.52)throw Error('Unexpected physics configuration')
 return {mj,m,d,cfg}
}
