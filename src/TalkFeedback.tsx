import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MessagesSquare, TextQuote } from 'lucide-react'
import type { Talk } from './content/talks'
import { transcribeTake } from './talkSpeech'
import { prepareTalk } from './talkBridge'

declare const __LOCAL_SPEECH__:boolean
type Props={onDraft:(dirty:boolean)=>void;talk:Talk;question:0|1;speech:string;reply:string}

export default function TalkFeedback({onDraft,talk,question,speech,reply}:Props){
  const [values,update]=useState(['',''])
  useEffect(()=>{
    onDraft(values.some(v=>!!v.trim()))
    return ()=>onDraft(false)
  },[values,onDraft])
  const [progress,report]=useState('')
  const [error,warn]=useState('')
  const abort=useRef<AbortController|null>(null)
  const focus=useRef<(HTMLTextAreaElement|null)[]>([])
  const cancel=useRef<HTMLButtonElement>(null)
  const start=useRef<(HTMLButtonElement|null)[]>([])
  const restore=useRef<HTMLElement|null>(null)
  const running=!!progress
  useLayoutEffect(()=>{
    if(running)cancel.current?.focus()
    else if(restore.current){
      restore.current.focus()
      restore.current=null
    }
  },[running])
  useEffect(()=>{
    function leave(){abort.current?.abort();abort.current=null;update(['','']);report('')}
    window.addEventListener('pagehide',leave)
    return ()=>{window.removeEventListener('pagehide',leave);abort.current?.abort()}
  },[])

  function setText(index:number,value:string){
    update(previous=>previous.map((entry,i)=>i===index?value:entry))
    warn('')
  }
  async function convert(url:string,i:number){
    if(abort.current||!url)return
    if(values[i].trim()&&!confirm('Deinen Text durch das neue Transkript ersetzen?'))return
    const controller=abort.current=new AbortController()
    const {signal}=controller
    warn('')
    report('Aufnahme wird gelesen …')
    let target:HTMLElement|null=start.current[i]
    try{
      const text=await transcribeTake(url,signal,(n,total)=>{
        if(!signal.aborted)report('Lokale Erkennung · Teil '+n+' von '+total)
      })
      if(signal.aborted)return
      setText(i,text)
      target=focus.current[i]
    }catch(error){
      if(!signal.aborted)warn(error instanceof Error?error.message:'Bitte versuche es noch einmal.')
    }finally{
      if(abort.current===controller){
        const returnFocus=document.activeElement===cancel.current||document.activeElement===document.body
        abort.current=null
        report('')
        if(returnFocus)restore.current=target
      }
    }
  }
  function open(){
    if(abort.current)return
    try{
      prepareTalk(talk,question,values[0],values[1])
      location.hash='tutor/conversation/vortrag/'+talk.id
    }catch(e){warn((e as Error).message)}
  }

  return <section className="panel stack talk-transfer" onKeyDown={e=>{
    if(e.key==='Enter'&&e.repeat&&e.target instanceof HTMLButtonElement)e.preventDefault()
  }}>
    <h2>Mit dem KI-Tutor weiterüben</h2>
    <p>Lass dir eine neue Rückfrage stellen oder füge deinen Beitrag für sprachliches Feedback ein.</p>
    {__LOCAL_SPEECH__&&(speech||reply)&&<p className="muted">Die Spracherkennung läuft auf diesem PC. Prüfe das Transkript auf Hörfehler. Du kannst beide Texte ändern oder löschen.</p>}
    {['Vortrag','Antwort'].map((label,i)=>{
      const url=i===0?speech:reply
      return <div key={label} className="stack">
        <div className="row wrap between">
          <label htmlFor={'talk-text-'+i}><strong>{label} als Text</strong></label>
          {__LOCAL_SPEECH__&&url&&<button className="text-button" disabled={!!progress} ref={el=>{start.current[i]=el}}
            onClick={()=>convert(url,i)}><TextQuote/>{label} lokal umwandeln</button>}
        </div>
        <textarea id={'talk-text-'+i} rows={3} ref={el=>{focus.current[i]=el}} value={values[i]}
          placeholder="Optional" readOnly={!!progress} onChange={e=>setText(i,e.target.value)}/>
      </div>
    })}
    {progress&&<div className="row wrap between"><span role="status"><strong>{progress}</strong></span>
      <button className="secondary" ref={cancel} onClick={()=>abort.current?.abort()}>Erkennung abbrechen</button>
    </div>}
    {error&&<p role="alert" className="warning">{error}</p>}
    <small>Beim Wechsel zum Chat gehen die Aufnahmen verloren. Nur die Aufgabe und die Texte aus diesen Feldern kommen in den Entwurf. Erst „Senden“ übermittelt deine Nachricht an OpenAI.</small>
    <button className="secondary" disabled={!!progress} onClick={open}><MessagesSquare/>Im KI-Tutor öffnen</button>
  </section>
}
