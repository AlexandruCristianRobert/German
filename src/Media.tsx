import { useEffect, useRef, useState } from 'react'
import { initialRecorder, SentenceRecorder } from './recorderLogic'
import { CircleStop, Mic, Play, RotateCcw, Square, Volume2 } from 'lucide-react'

let current: HTMLAudioElement | null = null
export function Speaker({file,text}:{file:string; text:string}) {
  const ref = useRef<HTMLAudioElement>(null)
  const [playing,setPlaying] = useState(false)
  const [failed,setFailed] = useState(false)
  useEffect(()=>{
    const player = ref.current
    return ()=>{player?.pause();if(current===player)current=null}
  },[])
  return <>
    <audio ref={ref} src={'./audio/'+file+'.mp3'} preload="none" onPause={()=>setPlaying(false)} onPlay={()=>setPlaying(true)}/>
    <button className="icon" title={playing?'Anhalten':'Anhören'} aria-label={(playing?'Anhalten':'Anhören')+' – '+text.slice(0,40)}
      onClick={async ()=>{
        const audio = ref.current!
        if (!audio.paused) {audio.pause();return}
        current?.pause()
        current=audio
        setFailed(false)
        try { audio.currentTime=0; await audio.play() } catch { setFailed(true) }
      }}>{playing?<Square size={17}/>:<Volume2 size={20}/>}</button>
    {failed && <small role="alert">Audio nicht verfügbar.</small>}
  </>
}

export function Player({file}:{file:string}) {
  const ref=useRef<HTMLAudioElement>(null)
  const [failed,error]=useState(false)
  useEffect(()=>{
    const player=ref.current
    return ()=>{ player?.pause(); if(current===player)current=null }
  },[])
  return <div className="sound row">
    <audio controls ref={ref} src={'./audio/'+file+'.mp3'} preload="metadata"
      onError={()=>error(true)} onPlay={()=>{ if(current!==ref.current)current?.pause(); current=ref.current }}/>
    <select aria-label="Sprechtempo" defaultValue="1" onChange={e=>{ref.current!.playbackRate = Number(e.target.value)}}>
      {[0.7,0.85,1,1.15,1.3].map(n=><option key={n} value={n}>{n.toLocaleString('de')}×</option>)}
    </select>
    {failed && <p role="alert">Audio fehlt. Lies den Text oder verbinde dich erneut mit dem Internet.</p>}
  </div>
}

export function Recorder({onBusy}:{onBusy:(busy:boolean)=>void}) {
  const [{phase,error,src},update]=useState({...initialRecorder,src:''})
  const [seconds,tick]=useState(0)
  const recorder=useRef<SentenceRecorder|null>(null)
  const player=useRef<HTMLAudioElement>(null)
  useEffect(()=>{
    const sound=player.current
    return ()=>{sound?.pause();if(current===sound)current=null}
  },[phase,src])
  useEffect(()=>{
    const capture=new SentenceRecorder(state=>{
      update({...state,src:capture.recordingUrl})
      onBusy(state.phase!=='idle')
    },undefined,180_000)
    recorder.current=capture
    function leave(){player.current?.pause();capture.discard()}
    function onHide(){if(document.hidden){capture.stop();player.current?.pause()}}
    window.addEventListener('pagehide',leave)
    document.addEventListener('visibilitychange',onHide)
    return ()=>{
      window.removeEventListener('pagehide',leave)
      document.removeEventListener('visibilitychange',onHide)
      recorder.current=null
      capture.dispose()
    }
  },[onBusy])
  useEffect(()=>{
    if(phase!=='recording')return
    const id=setInterval(()=>tick(n=>n+1),1000)
    return ()=>clearInterval(id)
  },[phase])
  function begin(){
    player.current?.pause()
    current?.pause()
    tick(0)
    void recorder.current?.record()
  }
  return <div className="stack soft">
    <div className="row wrap">
      {phase==='idle'?
        <button className="secondary" onClick={begin}>{src?<RotateCcw/>:<Mic/>}{src?'Neu aufnehmen':'Aufnehmen'}</button>:
        <button className="secondary" disabled={phase==='finishing'} onClick={()=>recorder.current?.stop()}>
          <CircleStop color="#cd402a"/>{phase==='waiting'?'Zugriff abbrechen':phase==='finishing'?'Aufnahme wird vorbereitet …':'Stopp · '+seconds+' s'}
        </button>}
      {phase==='idle'&&src&&<>
        <audio ref={player} src={src} controls aria-label="Meine Aufnahme"
          onPlay={()=>{if(current!==player.current)current?.pause();current=player.current}}/>
        <button className="text-button" onClick={()=>recorder.current?.discard()}>Aufnahme verwerfen</button>
      </>}
    </div>
    {error&&<p role="alert">{error}</p>}
    <small>Optional, bis zu 3 Minuten. Beim Tabwechsel stoppt die Aufnahme. Sie bleibt im Browser und wird beim Verlassen der Aufgabe verworfen.</small>
  </div>
}

export function ReadReply({text}:{text:string}) {
  const [status,set]=useState('idle')
  const sound=useRef<HTMLAudioElement|null>(null)
  const abort=useRef<AbortController|null>(null)
  function stop(){
    abort.current?.abort()
    if(sound.current){ sound.current.pause();URL.revokeObjectURL(sound.current.src);sound.current=null }
    window.speechSynthesis?.cancel()
  }
  useEffect(()=>stop,[])
  const playing=status==='playing'
  async function speak(){
    stop()
    if(playing){set('idle');return}
    const controller=abort.current=new AbortController()
    set('playing')
    try {
      const r=await fetch('./api/voice',{method:'POST',headers:{'Content-Type':'application/json','X-Sprachwerk':'1'},
        body:JSON.stringify({text:text.slice(0,1600)}),signal:controller.signal})
      if(!r.ok)throw Error()
      const blob=await r.blob()
      if(controller.signal.aborted)return
      const voice=sound.current=new Audio(URL.createObjectURL(blob))
      voice.onended=()=>set('idle')
      await voice.play()
    } catch {
      if(controller.signal.aborted)return
      const german=window.speechSynthesis?.getVoices().find(v=>v.localService && /^de(-|$)/i.test(v.lang))
      if(!german){set('failed');return}
      const utterance=new SpeechSynthesisUtterance(text)
      utterance.voice=german
      utterance.lang='de-DE'
      utterance.onend=()=>set('idle');utterance.onerror=()=>set('failed')
      speechSynthesis.speak(utterance)
    }
  }
  return <button className="text-button" onClick={speak}>{playing?<Square/>:<Play/>}
    {playing?'Stopp':status==='failed'?'Ton erneut versuchen':'Vorlesen'}</button>
}
