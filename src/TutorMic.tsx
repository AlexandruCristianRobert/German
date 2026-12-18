import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Mic, Square, Undo2, X } from 'lucide-react'
import { LocalSpeech, type SpeechState } from './localSpeech'
import { stopTutorVoice } from './TutorVoice'

declare const __LOCAL_SPEECH__:boolean
interface SpeechRecognition {
  lang:string
  start():void
  abort():void
  onresult:(e:{results:{transcript:string}[][]})=>void
  onerror:()=>void
  onend:()=>void
}
type BrowserInput=new()=>SpeechRecognition
const browser=window as Window & {SpeechRecognition?:BrowserInput;webkitSpeechRecognition?:BrowserInput}
const recognition=browser.SpeechRecognition??browser.webkitSpeechRecognition

type MicProps={
  text:string
  overflow:string
  extra:(value:string)=>void
  change:(value:string)=>void
  lock:(busy:boolean)=>void
  editor:RefObject<HTMLTextAreaElement|null>
}
const idle:SpeechState={phase:'idle',error:''}

export function TutorMic({text,change,lock,editor,overflow,extra}:MicProps){
  const [state,update]=useState(idle)
  const [seconds,tick]=useState(0)
  const [inserted,mark]=useState<{before:string;after:string}>()
  const session=useRef<LocalSpeech|null>(null)
  const online=useRef<SpeechRecognition|null>(null)
  const draft=useRef('')
  const restoreFocus=useRef<'editor'|'start'|null>(null)
  const startButton=useRef<HTMLButtonElement>(null)
  const cancelButton=useRef<HTMLButtonElement>(null)
  const convertButton=useRef<HTMLButtonElement>(null)
  const overflowFocus=useRef(false)
  const overflowField=useRef<HTMLTextAreaElement>(null)
  const active=state.phase!=='idle'
  const recording=state.phase==='recording'
  const finished=inserted&&inserted.after===text

  function cancel(){
    session.current?.cancel()
    if(online.current){
      const service=online.current
      online.current=null
      service.abort()
      notify(idle)
    }
  }

  const notify=useCallback((next:SpeechState)=>{
    update({phase:next.phase,error:next.error})
    lock(next.phase!=='idle')
    if(next.phase!=='idle')return
    const before=draft.current
    draft.current=''
    if(!next.transcript){
      restoreFocus.current='start'
      return
    }
    const after=before+(before&&!/\s$/.test(before)?' ':'')+next.transcript.trim()
    if(after.length>8000){
      restoreFocus.current=null
      overflowFocus.current=true
      extra(next.transcript)
      return
    }
    restoreFocus.current='editor'
    mark({before,after})
    change(after)
  },[change,lock,extra])

  // Wait for React to re-enable the composer. The next animation frame
  // can run before the asynchronous transcript update reaches the DOM.
  useLayoutEffect(()=>{
    if(state.phase!=='idle')return
    const target=restoreFocus.current
    restoreFocus.current=null
    if(document.hidden)return
    if(target==='start')startButton.current?.focus({preventScroll:true})
    if(target==='editor'){
      const field=editor.current
      if(!field)return
      field.focus()
      field.setSelectionRange(field.value.length,field.value.length)
    }
  },[state,editor])

  useEffect(()=>{
    const mic=__LOCAL_SPEECH__?new LocalSpeech(notify):null
    session.current=mic
    function hide(){cancel()}
    function visibility(){if(document.hidden)hide()}
    window.addEventListener('pagehide',hide)
    document.addEventListener('visibilitychange',visibility)
    function key(event:KeyboardEvent){if(event.key==='Escape')cancel()}
    window.addEventListener('keydown',key)
    return ()=>{
      window.removeEventListener('keydown',key)
      window.removeEventListener('pagehide',hide)
      document.removeEventListener('visibilitychange',visibility)
      mic?.dispose()
      session.current=null
      const service=online.current
      online.current=null
      service?.abort()
    }
  },[notify])

  useEffect(()=>{
    if(overflow&&overflowFocus.current){overflowFocus.current=false;overflowField.current?.focus()}
    else if(recording&&__LOCAL_SPEECH__)convertButton.current?.focus()
    else if(active)cancelButton.current?.focus()
  },[active,recording,overflow])

  useEffect(()=>{
    if(!recording)return
    const id=setInterval(()=>tick(value=>Math.min(value+1,45)),1000)
    return ()=>clearInterval(id)
  },[recording])

  function start(){
    stopTutorVoice()
    tick(0)
    draft.current=text
    if(session.current){
      void session.current.start()
      return
    }
    // A separately labelled browser service is available on installations
    // without Whisper. A failed local request never falls back to it.
    if(!recognition||__LOCAL_SPEECH__)return
    const failed=()=>{
      online.current=null
      notify({phase:'idle',error:'Browser-Diktat nicht verfügbar. Bitte tippe deine Antwort.'})
    }
    try{
      const service=online.current=new recognition()
      service.lang='de-DE'
      let result=''
      service.onresult=event=>{
        if(online.current===service)result=event.results[0]?.[0]?.transcript?.trim()||''
      }
      service.onerror=()=>{if(online.current===service)failed()}
      service.onend=()=>{
        if(online.current!==service)return
        online.current=null
        notify(result?{...idle,transcript:result}:{...idle,error:'Keine Sprache erkannt. Bitte versuche es erneut.'})
      }
      lock(true)
      update({phase:'recording',error:''})
      service.start()
    }catch{failed()}
  }

  if(!__LOCAL_SPEECH__&&!recognition)return null
  const prompt=__LOCAL_SPEECH__?'Bis zu 45 Sek. · Whisper wandelt Sprache auf diesem PC in Text um.':
    'Beim Browser-Diktat kann dein Browser Sprache online verarbeiten.'
  return <div className="mic-input stack" onKeyDown={event=>{
    if(event.key==='Enter'&&event.repeat&&event.target instanceof HTMLButtonElement)event.preventDefault()
  }}>
    <div className="row wrap">
      {!active?<button className="secondary" type="button" aria-describedby="mic-privacy" ref={startButton} disabled={!!overflow} onClick={start}>
        <Mic/>{__LOCAL_SPEECH__?'Lokal diktieren':'Browser-Diktat'}
      </button>:<>
        {recording&&__LOCAL_SPEECH__&&<button className="primary" type="button" ref={convertButton} onClick={()=>session.current?.stop()}>
          <Square/>In Text umwandeln
        </button>}
        <button className="text-button" type="button"
          ref={cancelButton} onClick={cancel}><X/>Diktat abbrechen</button>
      </>}
      {!active&&<small id="mic-privacy">{prompt}</small>}
      <small role="status">{state.phase==='waiting'?'Mikrofon wird angefragt …':
        recording?'Ich höre zu …':active?'Sprache wird auf diesem PC erkannt …':
        finished?'Prüfe den Text vor dem Senden.':''}</small>
      {recording&&__LOCAL_SPEECH__&&<strong className="mic-time">{seconds} / 45 s</strong>}
      {finished&&!active&&!overflow&&<button className="text-button" onClick={()=>{
        change(inserted.before)
        mark(undefined)
        editor.current?.focus()
      }}><Undo2/>Diktat rückgängig</button>}
    </div>
    {state.error&&<p role="alert" className="warning">{state.error}</p>}
    {overflow&&<div className="warning stack">
      <strong role="alert">Der Text ist zu lang zum Einfügen. Kopiere die gewünschten Sätze in deine Nachricht.</strong>
      <textarea aria-label="Erkanntes Diktat" rows={4} ref={overflowField} value={overflow} readOnly/>
      <button className="text-button" onClick={()=>{extra('');editor.current?.focus()}}>Diktat verwerfen</button>
    </div>}
  </div>
}
