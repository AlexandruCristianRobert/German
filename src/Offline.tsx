import { useEffect, useSyncExternalStore } from 'react'
import { CheckCircle2, Download, RefreshCw } from 'lucide-react'

type Mode='waiting'|'checking'|'download'|'ready'|'error'
type View={mode:Mode;online:boolean;done?:number;total?:number;notice?:string}
let view:View={mode:'waiting',online:navigator.onLine}
const read=()=>view
const listeners=new Set<()=>void>()
function listen(fn:()=>void){
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
function update(fields:Partial<View>){
  view={...view,...fields}
  listeners.forEach(fn=>fn())
}

// The operation belongs to this tab. Changing exercises should not start
// another download, lose its progress or keep an unmounted component alive.
let active:MessagePort|undefined
let timer:ReturnType<typeof setTimeout>|undefined
function finish(){
  clearTimeout(timer)
  active?.close()
  active=undefined
}
function fail(){
  finish()
  update({mode:'error',done:undefined,total:undefined,
    notice:'Der Speicherstand lässt sich gerade nicht prüfen. Prüfe den freien Speicher und versuche es erneut.'})
}

let partial=false
function refresh(download=false){
  if(active)return
  const worker=navigator.serviceWorker?.controller
  if(!worker){
    update({mode:'waiting',done:undefined,total:undefined})
    clearTimeout(timer)
    timer=setTimeout(fail,15000)
    return
  }
  clearTimeout(timer)
  const channel=new MessageChannel()
  const port=active=channel.port1
  update({mode:download?'download':'checking',online:navigator.onLine,notice:undefined,done:undefined,total:undefined})
  timer=setTimeout(fail,30000)
  port.onmessageerror=fail
  port.onmessage=({data})=>{
    if(port!==active)return
    if(data?.running){
      download=true
      update({mode:'download'})
      return
    }
    if(!data||data.error||!Number.isInteger(data.done)||!Number.isInteger(data.total)||
      data.done<0||data.total<=0||data.done>data.total)return fail()
    const {done,total}=data
    clearTimeout(timer)
    if(download&&done!==total){
      timer=setTimeout(fail,30000)
      // Avoid repainting on every cache hit.
      if(done===1||done%5===0)update({done,total})
      return
    }
    finish()
    // Progress from the worker means attempted files. Confirm the actual
    // cache contents before claiming availability, including after a retry.
    if(download){
      partial=!!data.failed
      return refresh()
    }
    const missing=total-done
    if(!missing)partial=false
    const notice=!missing?'Alle '+total+' Audiodateien sind offline verfügbar.':
      partial?missing+(missing===1?' Datei fehlt noch.':' Dateien fehlen noch.')+
        ' Prüfe deine Verbindung und den freien Speicher.':undefined
    update({mode:'ready',done,total,notice})
  }
  try{worker.postMessage(download?'download':'status',[channel.port2])}
  catch{fail()}
}

export function Offline(){
  const {mode,done,total,notice,online}=useSyncExternalStore(listen,read)
  const complete=mode==='ready'&&done===total
  const loading=mode==='download'
  const check=complete||mode==='error'
  const pending=loading||mode==='checking'||mode==='waiting'
  const supported=!!navigator.serviceWorker
  useEffect(()=>{
    if(!navigator.serviceWorker)return
    function connection(){
      update({online:navigator.onLine})
      refresh()
    }
    function visible(){if(!document.hidden)connection()}
    function changed(){
      finish()
      refresh()
    }
    connection()
    navigator.serviceWorker.addEventListener('controllerchange',changed)
    window.addEventListener('online',connection)
    window.addEventListener('offline',connection)
    window.addEventListener('pageshow',connection)
    document.addEventListener('visibilitychange',visible)
    return ()=>{
      navigator.serviceWorker.removeEventListener('controllerchange',changed)
      window.removeEventListener('online',connection)
      window.removeEventListener('offline',connection)
      window.removeEventListener('pageshow',connection)
      document.removeEventListener('visibilitychange',visible)
    }
  },[])
  const label=!supported?'Dieser Browser unterstützt den Offline-Modus hier nicht.':
    mode==='waiting'?'Der Offline-Modus wird eingerichtet …':
    mode==='checking'?'Die gespeicherten Dateien werden geprüft …':
    loading?'Die Audios werden gespeichert. Du kannst im selben Tab weiterüben.':
    notice||(!online?'Du bist offline. Verbinde dich mit dem Internet, um weitere Audios zu speichern.':'')
  return <section className="panel stack">
    <h2>Offline üben</h2>
    <p>Lektionen und angehörte Beispiele bleiben im Browserspeicher. Für die ganze Sammlung brauchst du rund 48 MB. Beim Download werden nur fehlende Audios geladen.</p>
    {done!==undefined&&total!==undefined&&<div>
      <div className="row wrap between">
        <strong>{done} von {total} {loading?'geprüft':'gespeichert'}</strong>
        {complete&&<CheckCircle2 size={20} color="var(--green)" aria-hidden="true"/>}
      </div>
      <progress style={{width:'100%',accentColor:'var(--green)'}} value={done} max={total}
        aria-label={loading?'Geprüfte Audiodateien':'Gespeicherte Audiodateien'}/>
    </div>}
    <div role="status" hidden={!label}>{label}</div>
    {supported&&<button type="button" className="secondary"
      disabled={pending||!online&&!check} onClick={()=>refresh(!check)}>
      {check?<><RefreshCw/>Speicherstand prüfen</>:<><Download/>{loading?'Download läuft …':'Alle Audios speichern'}</>}
    </button>}
  </section>
}
