import { useLayoutEffect, useRef, useState } from 'react'
import { Pause, Play, Repeat, RotateCcw, RotateCw, Square } from 'lucide-react'
import { clockLabel, currentTurn } from './radioPractice'
import { radioFile, type Broadcast, type RadioTiming } from './radioTypes'

export function useBroadcast(b:Broadcast,timing:RadioTiming){
  const audio=useRef<HTMLAudioElement>(null)
  const [time,tick]=useState(0)
  const [rate,speed]=useState(1)
  const [playing,setPlaying]=useState(false)
  const [error,warn]=useState(false)
  const [part,select]=useState<number>()
  const [repeat,loop]=useState(false)
  const operation=useRef(0)
  const loading=useRef<Promise<void>|null>(null)
  const cancel=useRef<AbortController|null>(null)
  const queuedTime=useRef(0)
  const {points,wave}=timing
  const length=points[6]

  // A service worker can take over between two range requests on a first
  // visit. Give the player one stable copy for all seeks in this episode.
  function prepare(a:HTMLAudioElement){
    if(loading.current)return loading.current
    if(a.src&&!a.error)return
    if(a.src)URL.revokeObjectURL(a.src)
    const control=cancel.current=new AbortController()
    loading.current=fetch('./audio/'+radioFile(b.id),{signal:control.signal})
      .then(response=>{
        if(!response.ok)throw Error('audio')
        return response.blob()
      })
      .then(blob=>{
        if(control.signal.aborted)return
        a.src=URL.createObjectURL(blob)
        a.currentTime=queuedTime.current
      })
      .finally(()=>{if(!control.signal.aborted)loading.current=null})
    return loading.current
  }

  useLayoutEffect(()=>{
    const a=audio.current!
    function pause(){operation.current++;a.pause();setPlaying(false)}
    function onHidden(){if(document.hidden)pause()}
    function failed(){pause();warn(true)}
    function progress(){tick(Math.min(length,a.currentTime))}
    prepare(a)?.catch(()=>{if(audio.current===a&&!cancel.current?.signal.aborted)failed()})
    a.addEventListener('timeupdate',progress)
    a.addEventListener('error',failed)
    window.addEventListener('pagehide',pause)
    document.addEventListener('visibilitychange',onHidden)
    return ()=>{
      a.removeEventListener('timeupdate',progress)
      a.removeEventListener('error',failed)
      window.removeEventListener('pagehide',pause)
      document.removeEventListener('visibilitychange',onHidden)
      operation.current++
      cancel.current?.abort()
      loading.current=null
      a.pause()
      if(a.src)URL.revokeObjectURL(a.src)
      a.removeAttribute('src')
      a.load()
    }
  },[b.id,length])

  function stop(){
    operation.current++
    audio.current?.pause()
    setPlaying(false)
  }

  async function play(start:number,index?:number){
    const a=audio.current
    if(!a)return
    const id=++operation.current
    warn(false)
    select(index)
    try{
      queuedTime.current=start
      tick(start)
      setPlaying(true)
      const pending=prepare(a)
      if(pending)await pending
      if(id!==operation.current)return
      a.currentTime=queuedTime.current
      a.playbackRate=a.defaultPlaybackRate
      await a.play()
    }catch{if(id===operation.current){warn(true);setPlaying(false)}}
  }

  useLayoutEffect(()=>{
    const a=audio.current
    if(!a||part===undefined||!playing)return
    const end=points[part+1]
    // timeupdate alone is too coarse to stop inside the pause between speakers.
    const timer=setInterval(()=>{
      if(a.seeking||a.paused||a.currentTime<end)return
      if(repeat){a.currentTime=points[part];tick(points[part]);return}
      stop()
      select(undefined)
      tick(end)
    },35)
    return ()=>clearInterval(timer)
  },[playing,part,points,repeat])

  function seek(t:number){
    const a=audio.current
    if(!a)return
    select(undefined)
    const target=Math.min(length,Math.max(0,t))
    queuedTime.current=target
    if(a.src&&!a.error)a.currentTime=target
    tick(target)
  }
  function stopExcerpt(){
    if(part!==undefined){stop();select(undefined)}
  }
  function toggle(){
    if(playing){stop();return}
    const at=audio.current?.src&&!audio.current.error?audio.current.currentTime:queuedTime.current
    play(at>=length-.08?points[part??0]:at,part)
  }
  function turn(index:number){
    if(playing&&part===index){stop();select(undefined);return}
    play(points[index],index)
  }
  function pace(value:number){
    speed(value)
    if(audio.current){
      audio.current.defaultPlaybackRate=value
      audio.current.playbackRate=value
    }
  }
  function reset(){
    stop()
    seek(0)
    loop(false)
  }
  const active=currentTurn(points,time)
  const player=<section className="radio-player" aria-label="Wiedergabe">
    <audio ref={audio} preload="metadata"
      onPlaying={e=>{if(!e.currentTarget.paused)setPlaying(true)}}
      onPause={e=>{if(e.currentTarget.paused&&!e.currentTarget.ended)setPlaying(false)}}
      onEnded={e=>{
        if(!e.currentTarget.ended)return
        if(playing&&part!==undefined&&repeat&&!document.hidden)play(points[part],part)
        else{stop();select(undefined);tick(length)}
      }}/>
    <div className="row wrap between">
      <strong>{b.speakers[active%2]}</strong>
      <span>{part===undefined?'Gespräch':'Ausschnitt '+(part+1)}</span>
    </div>
    <div className="radio-track">
      <div className="radio-wave" aria-hidden="true">
        {wave.map((value,i)=><i key={i} style={{height:Math.max(6,value)+'%'}}
          className={i/wave.length<=time/length?'elapsed':''}/>)}
      </div>
      <input type="range" min={0} max={Math.floor(length)} step={1} value={Math.min(Math.floor(length),Math.round(time))}
        aria-label="Abspielposition" aria-valuetext={clockLabel(time)+' von '+clockLabel(length)}
        onChange={e=>seek(Number(e.target.value)===Math.floor(length)?length:Number(e.target.value))}/>
    </div>
    <div className="row between radio-time"><span>{clockLabel(time)}</span><span>{clockLabel(length)}</span></div>
    <div className="row between radio-controls">
      <button title="10 Sekunden zurück" aria-label="10 Sekunden zurück" onClick={()=>seek(time-10)}><RotateCcw/><span>10</span></button>
      <button className="radio-play" onClick={toggle} aria-label={playing?'Pause':error?'Erneut laden':time>0&&time<length?'Weiterhören':'Gespräch abspielen'}>
        {playing?<Pause/>:<Play/>}
      </button>
      <button title="10 Sekunden weiter" aria-label="10 Sekunden weiter" onClick={()=>seek(time+10)}><RotateCw/><span>10</span></button>
      <select aria-label="Hörtempo" value={rate} onChange={e=>pace(Number(e.target.value))}>
        {[.7,.85,1,1.15,1.3].map(n=><option key={n} value={n}>{n.toLocaleString('de')}×</option>)}
      </select>
    </div>
    <div className="row between wrap radio-repeat">
      <button onClick={reset}><RotateCcw size={16}/>Zum Anfang</button>
      <button aria-pressed={repeat} onClick={()=>loop(!repeat)}><Repeat size={16}/>Ausschnitt wiederholen</button>
    </div>
    {error&&<p role="alert">Das Audio ist nicht verfügbar. Öffne das Transkript oder lade das Gespräch online erneut.</p>}
  </section>
  return {player,active,part,playing,turn,reset,points,stop,stopExcerpt,toggle,time,error}
}

export type RadioControls=ReturnType<typeof useBroadcast>
export function Clip({player:p,index,label}:{player:RadioControls;index:number;label:string}){
  const audible=p.playing&&p.part===index
  return <button className="text-button radio-clip" onClick={()=>p.turn(index)}>
    {audible?<Square/>:<Play/>}{label} {audible?'stoppen':'anhören'} · {clockLabel(p.points[index])}
  </button>
}
