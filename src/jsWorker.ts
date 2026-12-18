import { newQuickJSWASMModuleFromVariant, newVariant } from 'quickjs-emscripten-core'
import variant from '@jitl/quickjs-wasmfile-release-sync'
import binary from '@jitl/quickjs-wasmfile-release-sync/wasm?url'
import { runJs } from './jsEngine'
import type { JsJob } from './jsTypes'

// No host functions, file loaders or browser APIs are installed in the guest.
// The parent also kills the entire worker on timeout or navigation.
self.onmessage=async({data}:MessageEvent<JsJob>)=>{
  let ready=false
  try{
    const engine=await newQuickJSWASMModuleFromVariant(newVariant(variant,{wasmLocation:binary}))
    self.postMessage({ready:true})
    ready=true
    self.postMessage({result:runJs(engine,data)})
  }catch{
    self.postMessage({error:ready?'Die Ausführung wurde abgebrochen. Prüfe Speicherverbrauch und Schleifen.':
      'QuickJS konnte nicht geladen werden. Öffne das Labor einmal mit Internetverbindung.'})
  }
}
