import { CourseNext, OutsideCourse, useCourseGuard } from './CourseNext'
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Lightbulb, Presentation, RefreshCw, Users } from 'lucide-react'
import { tracks, trackKeys } from './content'
import { talks, type Talk } from './content/talks'
import { advice, chooseTalk, criteria, currentTalk, finishTalk, outline, talkClip } from './talkPractice'
import { cueLimit, type TalkResult } from './talkLog'
import { TalkTake } from './TalkTake'
import { takeClock } from './takeTime'
import { useStudy } from './store'
import { localTutor } from './ui'
import './talk.css'

const Feedback=import.meta.env.DEV?lazy(()=>import('./TalkFeedback')):null
type Take={url:string;seconds:number}
type Step=0|1|2|3|4
const stages=['Stichpunkte','Vortrag','Rückfrage','Selbstcheck','Vortrag abgeschlossen']

function Clip({file,label,blocked=false,own=false}:{file:string;label:string;blocked?:boolean;own?:boolean}){
  const audio=useRef<HTMLAudioElement>(null)
  const [failed,fail]=useState(false)
  useLayoutEffect(()=>{
    const element=audio.current
    if(element&&own)element.disableRemotePlayback=true
    if(blocked)element?.pause()
    return ()=>element?.pause()
  },[blocked,file,own])
  return <div className="sound row">
    <audio controls aria-label={label} preload={file.includes('-ask-')?'metadata':'none'} ref={audio}
      src={own?file:'./audio/'+file+'.mp3'} onError={()=>fail(true)} inert={blocked}
      onPlay={event=>{if(blocked)event.currentTarget.pause()}}
      controlsList="nodownload noremoteplayback"/>
    {!own&&<select aria-label={'Tempo · '+label} defaultValue="1" disabled={blocked}
      onChange={event=>{if(audio.current)audio.current.playbackRate=audio.current.defaultPlaybackRate=Number(event.target.value)}}>
      {[.7,.85,1,1.15,1.3].map(n=><option key={n} value={n}>{n.toLocaleString('de')}×</option>)}
    </select>}
    {failed&&<small role="alert">{own?'Deine Aufnahme lässt sich nicht abspielen.':'Audio nicht verfügbar. Öffne den Text oder verbinde dich erneut mit dem Internet.'}</small>}
  </div>
}

function Notes({talk}:{talk:Talk}){
  const {state,set}=useStudy()
  const {notes,last}=currentTalk(state,talk.id)
  const [help,hint]=useState(false)
  return <>
    <p>Sprich 90 bis 120 Sekunden frei. Vergleiche zwei Möglichkeiten, nenne ein Beispiel und begründe deine Empfehlung. Danach kommt eine Rückfrage aus dem Publikum.</p>
    {last&&<div className="soft"><strong>Letzter Versuch · {takeClock(last.seconds)} min</strong>
      <p>{advice(last.marks)}</p></div>}
    <div className="row wrap between">
      <p>Schreib dir für jeden Schritt ein paar Wörter auf.</p>
      <button className="text-button" aria-pressed={help} onClick={()=>hint(!help)}>
        <Lightbulb/>{help?'Satzanfänge ausblenden':'Satzanfänge zeigen'}
      </button>
    </div>
    <div className="talk-notes">
      {talk.steps.map((prompt,i)=><div key={i}>
        <label htmlFor={'talk-note-'+i}><b>{i+1}</b><strong>{prompt}</strong></label>
        {help&&<p id={'talk-start-'+i}>{talk.starters[i]}</p>}
        <textarea id={'talk-note-'+i} rows={2} placeholder="Stichwörter …" maxLength={cueLimit}
          aria-describedby={help?'talk-start-'+i:undefined} value={notes[i]}
          onChange={e=>{const value=e.target.value;set(s=>outline(s,talk.id,i,value))}}/>
      </div>)}
    </div>
    <small>Stichpunkte sind freiwillig und bleiben in diesem Browser. Beim Verlassen der Übung werden Aufnahmen gelöscht.</small>
  </>
}

function CueCard({talk}:{talk:Talk}){
  const {state}=useStudy()
  const {notes}=currentTalk(state,talk.id)
  return <details className="talk-cues" open>
    <summary>Deine Stichpunkte</summary>
    <ol>{talk.steps.map((prompt,i)=><li className={notes[i].trim()?'prewrap':'muted'} key={prompt}>
      {notes[i].trim()||prompt}</li>)}</ol>
  </details>
}

function Compare({talk,q,speech,reply}:{talk:Talk;q:0|1;speech:Take;reply:Take}){
  return <div className="talk-compare stack">
    <div className="row wrap between">
      <strong>Vortrag · {takeClock(speech.seconds)} min</strong>
      <strong>Antwort · {takeClock(reply.seconds)} min</strong>
    </div>
    {speech.seconds<60&&<p>Du hast weniger als eine Minute gesprochen. Versuche beim nächsten Mal, ein Beispiel genauer zu schildern.</p>}
    {speech.url&&<Clip own file={speech.url} label="Dein Vortrag im Vergleich"/>}
    <details onToggle={event=>{if(!event.currentTarget.open)event.currentTarget.querySelector('audio')?.pause()}}>
      <summary>Beispielvortrag anhören und lesen</summary>
      <Clip file={talkClip(talk.id,'model')} label="Beispielvortrag"/>
      <p>{talk.model}</p>
    </details>
    <p><strong>Rückfrage</strong> · {talk.questions[q]}</p>
    {reply.url&&<Clip own file={reply.url} label="Deine Antwort im Vergleich"/>}
    <details onToggle={event=>{if(!event.currentTarget.open)event.currentTarget.querySelector('audio')?.pause()}}>
      <summary>Beispielantwort anhören und lesen</summary>
      <Clip file={talkClip(talk.id,'reply',q)} label="Beispielantwort"/>
      <p>{talk.answers[q]}</p>
    </details>
    <small>Die Beispiele sind mit einer synthetischen Stimme vertont. Andere Lösungen sind möglich.</small>
  </div>
}

function Review({marks,rate}:{marks:(boolean|null)[];rate:(i:number,v:boolean)=>void}){
  return <>
    <p>Wie lief es? Vergleiche deinen Beitrag mit den Beispielen. Auch eine ehrliche Einschätzung mit „Noch üben“ zählt für dein Tagesziel.</p>
    <div className="talk-rating">
      {criteria.map(([title,text],i)=><fieldset key={title}>
        <legend><strong>{title}</strong> · {text}</legend>
        <div className="row wrap">
          {[true,false].map(v=><label key={String(v)} className="row">
            <input type="radio" name={'talk-score-'+i} checked={marks[i]===v} onChange={()=>rate(i,v)}/>
            {v?'Gelungen':'Noch üben'}
          </label>)}
        </div>
      </fieldset>)}
    </div>
    <small role="status">{marks.filter(v=>v!==null).length} von 4 eingeschätzt · Ein Abschluss pro Thema und Tag zählt.</small>
  </>
}

function Session({talk,retry}:{talk:Talk;retry:()=>void}){
  const {state,set}=useStudy()
  const [step,advance]=useState<Step>(0)
  const [speech,speak]=useState<Take|null>(null)
  const [reply,respond]=useState<Take|null>(null)
  const [busy,lock]=useState(false)
  const [previous]=useState(()=>currentTalk(state,talk.id).last)
  const [q,choose]=useState<0|1>(()=>previous?.question===0?1:0)
  const [marks,mark]=useState<(boolean|null)[]>([null,null,null,null])
  const heading=useRef<HTMLHeadingElement>(null)
  const panel=useRef<HTMLElement>(null)
  const jump=useRef(false)
  useLayoutEffect(()=>{
    const section=panel.current
    function pause(){section?.querySelectorAll('audio').forEach(player=>player.pause())}
    function hide(){if(document.hidden)pause()}
    window.addEventListener('pagehide',pause)
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      window.removeEventListener('pagehide',pause)
      document.removeEventListener('visibilitychange',hide)
    }
  },[])
  const next=talks[(talks.indexOf(talk)+1)%talks.length]
  const [hasDraft,writing]=useState(false)
  const hasAudio=!!(speech?.url||reply?.url)
  function leave(){
    return !hasAudio&&!hasDraft||confirm('Aufnahmen und ungespeicherte Texte gehen verloren. Fortfahren?')
  }
  useCourseGuard(()=>!busy&&leave())
  function go(n:Step){
    if(busy||n>=2&&!speech||n>=3&&!reply)return
    panel.current?.querySelectorAll('audio').forEach(player=>player.pause())
    jump.current=true
    advance(n)
  }
  useLayoutEffect(()=>{
    if(!jump.current)return
    jump.current=false
    heading.current?.focus({preventScroll:true})
    heading.current?.scrollIntoView({block:'start'})
  },[step])
  useLayoutEffect(()=>{
    if(document.hidden||!(step===1&&speech||step===2&&reply)||!document.activeElement?.closest('.talk-take'))return
    const nav=panel.current?.querySelector('.talk-nav')
    if(nav)nav.scrollIntoView({block:'nearest'})
  },[speech,reply])
  function reset(){mark([null,null,null,null])}
  function changeSpeech(value:Take|null){
    speak(value)
    reset()
    if(!value)advance(prev=>prev>1?1:prev)
  }
  function changeReply(value:Take|null){
    respond(value)
    reset()
    if(!value)advance(prev=>prev>2?2:prev)
  }
  function finish(){
    if(!speech||!reply||marks.includes(null))return
    const result:Omit<TalkResult,'day'>={seconds:speech.seconds,reply:reply.seconds,question:q,marks:marks as boolean[]}
    const now=new Date()
    set(s=>finishTalk(s,talk.id,result,now))
    go(4)
  }
  return <main className="narrow stack talk-page" ref={panel} onPlayCapture={event=>{
    panel.current?.querySelectorAll('audio').forEach(player=>{if(player!==event.target)player.pause()})
  }}>
    <div className="talk-head row wrap between">
      <h1 className="row"><Presentation/>Kurzvortrag</h1>
      <OutsideCourse><select aria-label="Thema des Vortrags" value={talk.id} disabled={busy} onChange={e=>{
        if(leave())location.hash='vortrag/'+e.target.value
      }}>
        {trackKeys.map(track=><optgroup key={track} label={tracks[track].title}>
          {talks.filter(t=>t.track===track).map(t=><option key={t.id} value={t.id}>{t.title}{state.talks?.[t.id]?.last?' ✓':''}</option>)}
        </optgroup>)}
      </select></OutsideCourse>
    </div>
    <section className={'talk-brief stack '+talk.track}>
      <div className="row wrap between">
        <span className="badge">{tracks[talk.track].title}</span>
        <span className="row"><Users size={18}/>{talk.audience}</span>
      </div>
      <h2>{talk.title}</h2>
      <p>{talk.situation}</p>
    </section>
    <section className="panel stack">
      <div className="talk-stage" aria-hidden="true">
        {stages.slice(0,4).map((name,i)=><span className={i<=step?'on':''} key={name}>{name}</span>)}
      </div>
      <h2 className="talk-heading" ref={heading} tabIndex={-1}>{step<4?(step+1)+' · ':''}{stages[step]}</h2>
      {step===0&&<Notes talk={talk}/>}
      <div className="stack" hidden={step!==1}>
        {step===1&&<CueCard talk={talk}/>}
        <TalkTake kind="speech" blocked={step!==1} onBusy={lock} onTake={changeSpeech}/>
      </div>
      <div className="stack" hidden={step!==2}>
        {step===2&&<div className="stack talk-question" key={'question-'+q}>
          <div className="row between wrap">
            <strong>Eine Frage genügt · Synthetische Stimme</strong>
            <button className="text-button" disabled={busy} onClick={()=>{
              if(reply&&!confirm('Die bisherige Antwort verwerfen und die Frage wechseln?'))return
              respond(null);reset();choose(q===1?0:1)
              heading.current?.focus()
            }}><RefreshCw/>Andere Rückfrage</button>
          </div>
          <Clip file={talkClip(talk.id,'ask',q)} label="Frage aus dem Publikum" blocked={busy}/>
          <details><summary>Frage lesen</summary><p>{talk.questions[q]}</p></details>
        </div>}
        <TalkTake key={q} kind="question" blocked={step!==2} onBusy={lock} onTake={changeReply}/>
      </div>
      {step===3&&speech&&reply&&<>
        <Compare talk={talk} q={q} speech={speech} reply={reply}/>
        <Review marks={marks} rate={(i,v)=>mark(prev=>prev.map((m,k)=>i===k?v:m))}/>
      </>}
      {step===4&&<div className="stack">
        <div className="feedback good">
          <h3 className="row"><Check/>Dein nächster Versuch</h3>
          <p>{advice(marks as boolean[])}</p>
        </div>
        {speech&&reply&&(speech.url||reply.url)&&<details onToggle={event=>{
          if(!event.currentTarget.open)event.currentTarget.querySelectorAll('audio').forEach(player=>player.pause())
        }}>
          <summary>Aufnahmen und Beispiele vergleichen</summary>
          <Compare talk={talk} q={q} speech={speech} reply={reply}/>
        </details>}
        {previous&&<p>Beim letzten Mal hast du {takeClock(previous.seconds)} min gesprochen. Diesmal waren es {takeClock(speech!.seconds)} min.</p>}
        <div className="row wrap between">
          <button className="secondary" onClick={()=>{if(leave())retry()}}><RefreshCw/>Noch einmal üben</button>
          <CourseNext><a className="primary" href={'#vortrag/'+next.id} onClick={e=>{if(!leave())e.preventDefault()}}>Nächstes Thema<ArrowRight/></a></CourseNext>
        </div>
      </div>}
      {step<4&&<div className="row wrap between talk-nav">
        {step>0?<button className="text-button" disabled={busy} onClick={()=>go((step-1) as Step)}><ArrowLeft/>Zurück</button>:<span/>}
        {step===3?<button className="primary" disabled={marks.includes(null)} onClick={finish}>Vortrag abschließen<Check/></button>:
          <button className="primary" disabled={busy||step===1&&!speech||step===2&&(!speech||!reply)} onClick={()=>go((step+1) as Step)}>
            {['Zum Vortrag','Zur Rückfrage','Zum Selbstcheck'][step]}<ArrowRight/>
          </button>}
      </div>}
    </section>
    {step===4&&localTutor&&Feedback&&speech&&reply&&<Suspense fallback={<p>Sprachfeedback wird geladen …</p>}>
      <Feedback onDraft={writing} talk={talk} question={q} speech={speech.url} reply={reply.url}/>
    </Suspense>}
  </main>
}

export default function TalkPage({start}:{start?:string}){
  const {state}=useStudy()
  const [talk]=useState(()=>chooseTalk(state,start))
  const [attempt,increase]=useState(0)
  useLayoutEffect(()=>{
    if(attempt){document.getElementById('content')?.focus();window.scrollTo(0,0)}
  },[attempt])
  return <Session key={attempt} talk={talk} retry={()=>increase(n=>n+1)}/>
}
