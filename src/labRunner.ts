// Both labs keep learner input in the tab and give each run a fresh worker.
export function runLab<T>(create:()=>Worker,job:unknown,signal:AbortSignal,unavailable:string,timeout:string){
  return new Promise<T>((resolve,reject)=>{
    if(signal.aborted){reject(signal.reason);return}
    const worker=create()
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
    timer=window.setTimeout(()=>fail(unavailable),15000)
    worker.onerror=event=>{event.preventDefault();fail(unavailable)}
    worker.onmessageerror=()=>fail(unavailable)
    worker.onmessage=({data}:MessageEvent<{ready:true}|{error:string}|{result:T}>)=>{
      if('ready' in data){
        clearTimeout(timer)
        timer=window.setTimeout(()=>fail(timeout),2500)
      }else if('error' in data)fail(data.error)
      else {cleanup();resolve(data.result)}
    }
    worker.postMessage(job)
  })
}
