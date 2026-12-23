export async function read(name){
 const r=await fetch(new URL(name,import.meta.url))
 if(!r.ok)throw Error(name+' HTTP '+r.status)
 const data=new Uint8Array(await r.arrayBuffer())
 if(data[0]===31&&data[1]===139)
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 return data
}
