import { useEffect, useRef, useState } from 'react'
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

export function Recorder() {
  const [src,change]=useState('')
  const [phase,setPhase]=useState<'ready'|'waiting'|'recording'|'error'>('ready')
  const [seconds,update]=useState(0)
  const recorder=useRef<MediaRecorder|null>(null)
  const mounted=useRef(true)
  useEffect(()=>{
    mounted.current=true
    return ()=>{
      mounted.current=false
      const r=recorder.current
      if(r?.state==='recording')r.stop()
      r?.stream.getTracks().forEach(t=>t.stop())
    }
  },[])
  useEffect(()=>()=>{if(src)URL.revokeObjectURL(src)},[src])
  useEffect(()=>{
    if(phase!=='recording')return
    const id=setInterval(()=>update(n=>n+1),1000)
    const stop=setTimeout(()=>recorder.current?.stop(),180000)
    return ()=>{clearInterval(id);clearTimeout(stop)}
  },[phase])
  async function begin(){
    setPhase('waiting')
    let stream:MediaStream|undefined
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return}
      const r=recorder.current=new MediaRecorder(stream)
      const chunks: Blob[]=[]
      r.ondataavailable=e=>chunks.push(e.data)
      r.onstop=()=>{
        r.stream.getTracks().forEach(t=>t.stop())
        if(mounted.current){
          change(URL.createObjectURL(new Blob(chunks,{type:r.mimeType})))
          setPhase('ready')
        }
      }
      r.start();change('');update(0);setPhase('recording')
    } catch {stream?.getTracks().forEach(t=>t.stop());setPhase('error')}
  }
  return <div className="stack soft">
    <div className="row wrap">
      {phase==='recording'? <button className="secondary" onClick={()=>recorder.current?.stop()}><CircleStop color="#cd402a"/>Stopp · {seconds} s</button>
       : <button className="secondary" disabled={phase==='waiting'} onClick={begin}>{src?<RotateCcw/>:<Mic/>}{phase==='waiting'?'Zugriff erlauben …':src?'Neu aufnehmen':'Aufnehmen'}</button>}
      {src && <audio src={src} controls/>}
    </div>
    {phase==='error' && <p role="alert">Mikrofon nicht verfügbar. Du kannst auch ohne Aufnahme laut üben.</p>}
    <small>Optional, bis zu 3 Minuten. Die Aufnahme bleibt im Browser und wird beim Verlassen der Aufgabe verworfen.</small>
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
