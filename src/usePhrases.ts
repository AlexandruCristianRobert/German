import { useCallback, useEffect, useRef, useState } from 'react'
import { phraseFile, secondsToRepeat } from './shadowPractice'

type Phase='idle'|'loading'|'playing'|'pause'|'finished'|'failed'

export function usePhrases(id:string, speed:number){
  const audio=useRef<HTMLAudioElement>(null)
  const session=useRef<AbortController|null>(null)
  const [phase,stage]=useState<Phase>('idle')
  const [line,select]=useState(0)
  const [seconds,count]=useState(0)
  const [progress,position]=useState(0)
  const [heard,remember]=useState([false,false,false])
  const busy=['loading','playing','pause'].includes(phase)

  const stop=useCallback(()=>{
    session.current?.abort()
    session.current=null
    stage('idle')
    position(0)
  },[])
  useEffect(()=>{
    function hide(){if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      session.current?.abort()
    }
  },[stop])

  function play(start:number,series=false){
    if(!audio.current)return
    const player=audio.current
    stop()
    const control=session.current=new AbortController()
    const signal=control.signal
    let index=start
    let timer:number
    function cleanup(){
      clearTimeout(timer)
      player.pause()
    }
    signal.addEventListener('abort',cleanup,{once:true})
    function fail(){
      if(signal.aborted)return
      control.abort()
      stage('failed')
    }
    function listen(){
      if(signal.aborted)return
      select(index)
      position(0)
      stage('loading')
      player.src=phraseFile(id,index)
      player.defaultPlaybackRate=player.playbackRate=speed
      timer=window.setTimeout(fail,15000)
      player.play().catch(fail)
    }
    player.addEventListener('error',fail,{signal})
    player.addEventListener('waiting',()=>{
      if(player.ended)return
      stage('loading')
      clearTimeout(timer)
      timer=window.setTimeout(fail,15000)
    },{signal})
    player.addEventListener('playing',()=>{
      clearTimeout(timer)
      stage('playing')
    },{signal})
    player.addEventListener('timeupdate',()=>{
      if(!player.ended&&player.duration>0)position(player.currentTime/player.duration)
    },{signal})
    player.addEventListener('ended',()=>{
      clearTimeout(timer)
      const finished=index
      remember(old=>old.map((v,i)=>v||i===finished))
      if(!series){
        control.abort()
        position(1)
        stage('finished')
        return
      }
      const duration=secondsToRepeat(player.duration,speed)
      const end=performance.now()+duration*1000
      stage('pause')
      function tick(){
        if(signal.aborted)return
        const left=Math.max(0,(end-performance.now())/1000)
        count(Math.ceil(left))
        position(1-left/duration)
        if(left>0)timer=window.setTimeout(tick,100)
        else if(index<2){index++;listen()}
        else {control.abort();stage('finished')}
      }
      tick()
    },{signal})
    listen()
  }
  return {audio,phase,line,heard,busy,progress,seconds,play,stop}
}
