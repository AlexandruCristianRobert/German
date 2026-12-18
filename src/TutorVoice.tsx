import { useEffect, useRef, useState } from 'react'
import { Play, Square } from 'lucide-react'
import { ReplyVoice, type VoiceStatus } from './tutorVoiceLogic'

export { stopTutorVoice } from './tutorVoiceLogic'

type Props={text:string;auto?:boolean;disabled?:boolean;speed?:number}

export function ReadReply({text,auto=false,disabled=false,speed=1}:Props){
  const [status,set]=useState<VoiceStatus>('idle')
  const [voice]=useState(()=>new ReplyVoice(set))
  const started=useRef(false)
  useEffect(()=>{
    set('idle')
    started.current=false
    return ()=>voice.stop(false)
  },[text,voice])
  useEffect(()=>voice.setSpeed(speed),[speed,voice])
  useEffect(()=>{
    if(disabled){voice.stop();return}
    if(!auto||started.current||!text.trim())return
    // Let a superseded mount clean up before issuing the first voice request.
    let current=true
    queueMicrotask(()=>{
      if(!current||started.current)return
      started.current=true
      void voice.read(text)
    })
    return ()=>{current=false}
  },[auto,disabled,text,voice])

  const playing=status==='playing'
  return <button type="button" className="text-button" disabled={disabled||!text.trim()} onClick={()=>{
    if(playing){voice.stop();return}
    started.current=true
    void voice.read(text)
  }}>
    {playing?<Square aria-hidden="true"/>:<Play aria-hidden="true"/>}
    {playing?'Stopp':status==='failed'?'Ton erneut versuchen':'Vorlesen'}
  </button>
}
