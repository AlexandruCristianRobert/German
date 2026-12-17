import type { Job,Response } from './sqlWorker'
import type { SqlRun } from './sqlEngine'

export function execute(job:Job,signal:AbortSignal){
  return new Promise<SqlRun>((resolve,reject)=>{
    if(signal.aborted){reject(signal.reason);return}
    const worker=new Worker(new URL('./sqlWorker.ts',import.meta.url),{type:'module'})
    let timer:number
    function cleanup(){
      clearTimeout(timer)
      worker.terminate()
      signal.removeEventListener('abort',cancel)
    }
    function fail(message:string){
      cleanup()
      reject(new Error(message))
    }
    function cancel(){
      cleanup()
      reject(signal.reason)
    }
    signal.addEventListener('abort',cancel,{once:true})
    const unavailable='SQLite konnte nicht geladen werden. Öffne das Labor einmal mit Internetverbindung und versuche es erneut.'
    timer=window.setTimeout(()=>fail(unavailable),15000)
    worker.onerror=event=>{event.preventDefault();fail(unavailable)}
    worker.onmessageerror=()=>fail(unavailable)
    worker.onmessage=({data}:MessageEvent<Response>)=>{
      if('ready' in data){
        clearTimeout(timer)
        timer=window.setTimeout(()=>fail('Die Abfrage dauert zu lange. Prüfe, wie du die Tabellen verknüpfst.'),2500)
      }else if('error' in data)fail(data.error)
      else {cleanup();resolve(data.result)}
    }
    worker.postMessage(job)
  })
}
