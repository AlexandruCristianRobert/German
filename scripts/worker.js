// The build supplies version, assets and audio. Keep caches scoped to this GitHub project.
const root=self.registration.scope
const prefix='sprachwerk:'+root
const core=prefix+':app:'+version
const clips=prefix+':audio'
const url=name=>new URL(name,root).href
const audioKey=name=>url(name)+'?rev='+audio[name]
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(core).then(cache=>cache.addAll(assets.map(name=>new Request(url(name),{cache:'reload'})))))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix+':app:')&&key!==core)await caches.delete(key)
    }
    const sounds=await caches.open(clips)
    const valid=new Set(Object.keys(audio).map(audioKey))
    for(const request of await sounds.keys())if(!valid.has(request.url))await sounds.delete(request)
    await self.clients.claim()
  })())
})
async function sound(name){
  const cache=await caches.open(clips)
  const id=audioKey(name)
  const stored=await cache.match(id)
  if(stored)return stored
  const response=await fetch(id)
  if(response.status!==200)throw Error('Audio unavailable')
  await cache.put(id,response.clone())
  return response
}
async function play(request,name){
  const response=await sound(name)
  const range=request.headers.get('Range')
  const match=range?.match(/^bytes=(\d+)-(\d*)$/i)
  if(!match)return response
  const data=await response.arrayBuffer()
  const start=Number(match[1])
  const end=match[2]?Math.min(Number(match[2])+1,data.byteLength):data.byteLength
  if(end<=start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.byteLength}})
  return new Response(data.slice(start,end),{status:206,headers:{
    'Content-Type':'audio/mpeg','Content-Length':String(end-start),'Accept-Ranges':'bytes',
    'Content-Range':'bytes '+start+'-'+(end-1)+'/'+data.byteLength,
  }})
}
self.addEventListener('fetch',event=>{
  const request=event.request
  if(request.method!=='GET'||!request.url.startsWith(root))return
  const name=request.url.slice(root.length).split(/[?#]/)[0]||'index.html'
  if(Object.hasOwn(audio,name))event.respondWith(play(request,name))
  else if(assets.includes(name))event.respondWith(caches.open(core).then(async cache=>
    (await cache.match(url(name)))||fetch(request)))
})
self.addEventListener('message',event=>{
  if(event.data!=='download' || !event.ports[0])return
  const port=event.ports[0]
  event.waitUntil((async()=>{
    const names=Object.keys(audio)
    const total=names.length
    let done=0
    let failed=0
    async function batch(){
      while(names.length){
        try{await sound(names.pop())}catch{failed++}
        port.postMessage({done:++done,total,failed})
      }
    }
    await Promise.all([batch(),batch(),batch(),batch()])
  })())
})
