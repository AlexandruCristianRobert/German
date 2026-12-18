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
  const response=await fetch(id,{signal:AbortSignal.timeout?.(20000)})
  if(response.status!==200)throw Error('Audio unavailable')
  // An HTTP 200 from a login page or an incomplete transfer is not a
  // usable MP3. Check the same digest prefix that versions this clip.
  const hash=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer())
  const revision=Array.from(new Uint8Array(hash,0,8),n=>n.toString(16).padStart(2,'0')).join('')
  if(revision!==audio[name])throw Error('Invalid audio')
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
  if(Object.hasOwn(audio,name))event.respondWith(play(request,name).catch(()=>fetch(request)))
  else if(assets.includes(name))event.respondWith(caches.open(core).then(async cache=>
    (await cache.match(url(name)))||fetch(request)))
})
// A retry, reload or second tab can subscribe while a download is
// underway. Each worker services all interested clients with one queue.
let downloading
const observers=new Set()
async function download(names){
  const total=names.length
  let done=0
  let failed=0
  async function batch(){
    while(names.length){
      try{await sound(names.pop())}catch{failed++}
      done++
      for(const port of observers){
        try{port.postMessage({done,total,failed})}catch{observers.delete(port)}
      }
    }
  }
  await Promise.all([batch(),batch(),batch(),batch()])
}
self.addEventListener('message',event=>{
  if((event.data!=='download'&&event.data!=='status')||!event.ports[0])return
  const port=event.ports[0]
  event.waitUntil((async()=>{
    const names=Object.keys(audio)
    const total=names.length
    if(event.data==='status'){
      if(downloading){
        observers.add(port)
        port.postMessage({running:true})
        await downloading
        return
      }
      try{
        const cache=await caches.open(clips)
        const cached=new Set((await cache.keys()).map(request=>request.url))
        const done=names.filter(name=>cached.has(audioKey(name))).length
        port.postMessage({done,total,failed:0})
      }catch{port.postMessage({error:true})}
      return
    }
    observers.add(port)
    downloading??=download(names).finally(()=>{
      downloading=undefined
      observers.clear()
    })
    await downloading
  })())
})
