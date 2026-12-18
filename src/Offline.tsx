import { useState } from 'react'
import { Download } from 'lucide-react'
export function Offline(){
  const [busy,working]=useState(false)
  const [label,set]=useState('')
  async function prepare(){
    const controller=navigator.serviceWorker?.controller
    if(!controller){set('Offline-Modus noch nicht bereit. Bitte lade die Seite erneut.');return}
    working(true)
    const channel=new MessageChannel()
    function timeout(){
      working(false)
      channel.port1.close()
      set('Verbindung unterbrochen. Versuche es erneut.')
    }
    let timer=setTimeout(timeout,30000)
    channel.port1.onmessage=({data:{done,total,failed}})=>{
      clearTimeout(timer)
      if(done===total){
        working(false)
        channel.port1.close()
        set(failed?failed+' Dateien fehlen noch. Starte den Download erneut.':'Alle '+total+' Audiodateien sind offline verfügbar.')
      }else{
        set(done+' von '+total+' geprüft')
        timer=setTimeout(timeout,30000)
      }
    }
    controller.postMessage('download',[channel.port2])
  }
  return <section className="panel stack">
    <h2>Offline üben</h2>
    <p>Lektionen und angehörte Beispielsätze werden im Browser zwischengespeichert. Lade alle Audiodateien für unterwegs herunter (rund 32 MB).</p>
    <button className="secondary" disabled={busy} onClick={prepare}><Download/>Alle Audios speichern</button>
    <span role="status">{label}</span>
  </section>
}
