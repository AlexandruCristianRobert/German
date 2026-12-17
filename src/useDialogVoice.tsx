import { useEffect, useRef, useState } from 'react'
import { Play, Square } from 'lucide-react'
import { type Dialog, fileName } from './dialogLogic'

export function useDialogVoice(dialog:Dialog,speed:number){
  const audio=useRef<HTMLAudioElement>(null)
  const generation=useRef(0)
  const timer=useRef<number>(0)
  const [active,select]=useState<number>()
  const [heard,finish]=useState(false)
  const [error,warn]=useState(false)
  const playing=active!==undefined
  useEffect(()=>{
    const sound=audio.current!
    function pause(){
      generation.current++
      window.clearTimeout(timer.current)
      sound.pause()
      select(undefined)
    }
    function onVisibility(){if(document.hidden)pause()}
    document.addEventListener('visibilitychange',onVisibility)
    return ()=>{
      document.removeEventListener('visibilitychange',onVisibility)
      generation.current++
      window.clearTimeout(timer.current)
      sound.pause()
      sound.onended=sound.onerror=sound.ontimeupdate=sound.onpause=null
    }
  },[])
  useEffect(()=>{
    if(audio.current)audio.current.defaultPlaybackRate=audio.current.playbackRate=speed
  },[speed])
  function stop(){
    generation.current++
    window.clearTimeout(timer.current)
    audio.current?.pause()
    select(undefined)
  }
  function play(start:number,all=false){
    stop()
    warn(false)
    const token=generation.current
    const sound=audio.current!
    function fail(){
      if(generation.current!==token)return
      stop()
      warn(true)
    }
    function next(index:number){
      if(generation.current!==token)return
      select(index)
      sound.onended=()=>{
        if(generation.current!==token)return
        if(all&&index+1<dialog.lines.length)next(index+1)
        else {stop();finish(true)}
      }
      sound.onerror=fail
      sound.onpause=()=>{
        if(generation.current===token&&sound.paused&&!sound.ended)stop()
      }
      function watchdog(){
        if(generation.current!==token)return
        window.clearTimeout(timer.current)
        timer.current=window.setTimeout(fail,15000)
      }
      sound.ontimeupdate=watchdog
      watchdog()
      const rate=sound.playbackRate
      sound.src='./audio/'+fileName(dialog.lesson,index)
      sound.playbackRate=rate
      void sound.play().catch(fail)
    }
    next(start)
  }
  function controls(label:string,start:number,all=false,disabled=false){
    return <>
      <button className="secondary" disabled={disabled} onClick={()=>playing?stop():play(start,all)}>
        {playing?<><Square/>Stopp</>:<><Play/>{label}</>}
      </button>
      {all&&<small role="status">{playing?(active!+1)+' / 6 · '+dialog.roles[active!%2]:heard?'Dialog gehört':'Zwei Stimmen · 6 Beiträge'}</small>}
      {error&&<p role="alert" className="warning">Ton nicht verfügbar. Lies den Text oder versuche es erneut.</p>}
    </>
  }
  return {active,playing,heard,controls,stop,player:<audio preload="none" ref={audio}/>}
}
