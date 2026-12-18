import { CourseNext } from './CourseNext'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowLeftRight, Check, ChevronLeft, Ear, Lightbulb, MessagesSquare, Mic, RotateCw, UserRound } from 'lucide-react'
import { findLesson, tracks, trackKeys } from './content'
import { dialogs } from './content/dialogs'
import { prepareDialog } from './dialogBridge'
import { fileName, finishDialog, roleKey, type Dialog, type Response, type Role } from './dialogLogic'
import { GermanKeys } from './GermanKeys'
import { localDay } from './learning'
import { ShadowRecorder } from './ShadowRecorder'
import { useStudy } from './store'
import { localTutor } from './ui'
import { useDialogVoice } from './useDialogVoice'
import './dialogs.css'

const roles=[0,1] as const
const link=(d:Dialog,role?:Role)=>'#dialog/'+d.lesson+(role===undefined?'':role===0?'/a':'/b')
const trackOf=(d:Dialog)=>findLesson(d.lesson)!.track
const rates=[.75,.9,1,1.15]
function useTempo(){
  const [speed,pace]=useState(()=>{
    try{
      const rate=Number(sessionStorage.getItem('sprachwerk.dialog.tempo'))
      if(rates.includes(rate))return rate
    }catch{/* Session storage is optional. */}
    return 1
  })
  return [speed,(value:number)=>{
    pace(value)
    try{sessionStorage.setItem('sprachwerk.dialog.tempo',String(value))}catch{/* In-memory fallback. */}
  }] as const
}

function PlaybackSpeed({speed,pace}:{speed:number;pace:(n:number)=>void}){
  return <label className="dialog-speed">Tempo
    <select value={speed} onChange={e=>pace(Number(e.target.value))}>
      {rates.map(n=><option key={n} value={n}>{n.toLocaleString('de')}×</option>)}
    </select>
  </label>
}

function Listen({dialog:d,speed}:{dialog:Dialog;speed:number}){
  const voice=useDialogVoice(d,speed)
  return <>
    {voice.player}
    <div className="row wrap">{voice.controls('Ganzen Dialog anhören',0,true)}</div>
    <details>
      <summary>Gespräch mitlesen</summary>
      <ol className="dialog-script">{d.lines.map((l,i)=>
        <li key={i} aria-current={voice.active===i?'step':undefined}>
          <strong>{d.roles[i%2]}</strong> {l.text}
        </li>)}
      </ol>
    </details>
  </>
}

function Setup({dialog}:{dialog:Dialog}){
  const {state,now}=useStudy()
  const [d,choose]=useState(dialog)
  const [speed,pace]=useTempo()
  const count=dialogs.flatMap(x=>roles.map(r=>state.dialogs?.[roleKey(x.lesson,r)])).filter(Boolean).length
  return <main className="narrow stack dialogues">
    <div className="row between wrap">
      <a className="text-button" href="#practice/speaking"><ChevronLeft/>Sprechen</a>
      <span className="badge">{count} von {dialogs.length*2} Rollen geübt</span>
    </div>
    <div className="dialog-intro"><h1>Dialogtraining</h1>
      <p>Wähle eine Rolle und antworte dreimal in eigenen Worten. Du kannst vorher zuhören oder direkt einsteigen.</p>
    </div>
    <label>Situation
      <select value={d.lesson} onChange={e=>{
        const scene=dialogs.find(item=>item.lesson===e.target.value)!
        choose(scene)
        history.replaceState(null,'',link(scene))
      }}>
        {trackKeys.map(t=><optgroup key={t} label={tracks[t].title}>
          {dialogs.filter(x=>trackOf(x)===t).map(x=>{
            const n=roles.filter(r=>state.dialogs?.[roleKey(x.lesson,r)]).length
            return <option key={x.lesson} value={x.lesson}>{x.title}{n?' · '+n+'/2':''}</option>
          })}
        </optgroup>)}
      </select>
    </label>
    <section className="panel stack dialog-preview">
      <div className="row between wrap"><span className="badge">{tracks[trackOf(d)].title}</span>
        <PlaybackSpeed speed={speed} pace={pace}/>
      </div>
      <div className="dialog-intro">
        <h2>{d.title}</h2><p>{d.scene}</p>
      </div>
      <Listen key={d.lesson} dialog={d} speed={speed}/>
    </section>
    <section className="stack">
      <h2>Welche Rolle übernimmst du?</h2>
      <div className="dialog-roles">{roles.map(r=>{
        const progress=state.dialogs?.[roleKey(d.lesson,r)]
        return <a className="panel stack" href={link(d,r)} key={r}>
          <div className="row between">
            <span className="dialog-person"><UserRound/></span>
            {progress&&<small className="row"><Check size={17}/>{progress.day===localDay(now)?'Heute geübt':'Geübt'} · {progress.confident}/3 sicher</small>}
          </div>
          <div><h3>{d.roles[r]}</h3><p className="muted">{r?'Du hörst zuerst zu.':'Du eröffnest das Gespräch.'}</p></div>
          <span className="text-button">Rolle übernehmen<ArrowRight/></span>
        </a>
      })}</div>
      <small>Du hörst zwei synthetische Stimmen. Die Antworten folgen einem festen Dialog. Du schätzt selbst ein, wie gut dir das Gespräch gelingt.</small>
    </section>
  </main>
}

type TurnProps={dialog:Dialog;index:number;role:Role;speed:number;advance:(answer?:Response)=>void}
function Turn({dialog:d,index,role,speed,advance}:TurnProps){
  const voice=useDialogVoice(d,speed)
  const own=index%2===role
  const [text,change]=useState('')
  const [open,show]=useState(false)
  const [busy,lock]=useState(false)
  const [spoken,say]=useState(false)
  const [hasTake,captured]=useState(false)
  const [read,seen]=useState(false)
  const editor=useRef<HTMLTextAreaElement>(null)
  const title=useRef<HTMLHeadingElement>(null)
  const feedback=useRef<HTMLHeadingElement>(null)
  const line=d.lines[index]
  useEffect(()=>{
    title.current?.focus({preventScroll:true})
    window.scrollTo(0,0)
  },[])
  useEffect(()=>{if(open)feedback.current?.focus()},[open])
  return <section className="panel stack dialog-step">
    {voice.player}
    <h2 className="row" tabIndex={-1} ref={title}>{own?<><Mic/>Du bist dran</>:<><Ear/>{d.roles[index%2]}</>}</h2>
    {!own?<><p>Hör zu und achte darauf, was dein Gegenüber erreichen möchte.</p>
      <div className="row wrap">{voice.controls('Beitrag anhören',index)}
        <button className="text-button" aria-expanded={open} onClick={()=>{seen(true);show(!open)}}>{open?'Text ausblenden':'Text anzeigen'}</button>
      </div>
      {open&&<div className="soft stack"><p>{line.text}</p><small>{line.tip}</small></div>}
      <button className="primary" disabled={!voice.heard&&!read} onClick={()=>advance()}>
        {index===5?'Zur Auswertung':'Antwort formulieren'}<ArrowRight/>
      </button>
    </>:<>
      <p className="task">{line.goal}</p>
      {!open&&<details><summary>Formulierungshilfe</summary><p>{line.hint}</p></details>}
      <ShadowRecorder conversation onInsert={open?undefined:words=>{
        if(text.trim()&&text!==words&&!confirm('Deine geschriebene Antwort durch den erkannten Text ersetzen?'))return
        change(words)
        requestAnimationFrame(()=>editor.current?.focus())
      }} onTake={captured} hideModel={!open} model={'./audio/'+fileName(d.lesson,index)}
        speed={speed} busy={voice.playing} stop={voice.stop} onBusy={lock}/>
      {!open?<div className="stack dialog-answer">
        {!hasTake&&<label className="row checkbox">
          <input type="checkbox" checked={spoken} onChange={e=>say(e.target.checked)}/>Ich habe laut geantwortet.
        </label>}
        <label>Oder schreib deine Antwort
          <textarea ref={editor} value={text} onChange={e=>change(e.target.value)} maxLength={700} rows={3} lang="de"/>
        </label>
        <GermanKeys editor={editor} change={change}/>
        <button className="primary" disabled={busy||(!hasTake&&!spoken&&!text.trim())} onClick={()=>show(true)}>Mit Beispiel vergleichen<ArrowRight/></button>
      </div>:<>
        {text.trim()&&<div><small>Deine Antwort</small><p className="prewrap">{text}</p></div>}
        <div className="soft stack">
          <h3 ref={feedback} tabIndex={-1}>Eine mögliche Antwort</h3>
          <p>{line.text}</p>
          <div>{voice.controls('Beispiel anhören',index,false,busy)}</div>
          <div className="row dialog-tip"><Lightbulb/>{line.tip}</div>
        </div>
        <p>Hast du dein Gesprächsziel erreicht? Deine Formulierung darf vom Beispiel abweichen.</p>
        <div className="row wrap">
          <button className="secondary" disabled={busy} onClick={()=>{
            voice.stop()
            show(false)
            requestAnimationFrame(()=>(text.trim()?editor:title).current?.focus())
          }}>Überarbeiten</button>
          <button className="secondary" disabled={busy} onClick={()=>advance({index,text,confident:false})}>Noch unsicher</button>
          <button className="primary" disabled={busy} onClick={()=>advance({index,text,confident:true})}>Ziel erreicht<Check/></button>
        </div>
      </>}
    </>}
  </section>
}

function Review({dialog:d,role,answers,restart}:{dialog:Dialog;role:Role;answers:Response[];restart:()=>void}){
  const title=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{title.current?.focus({preventScroll:true});window.scrollTo(0,0)},[])
  const other=role===0?1:0
  const next=dialogs[(dialogs.indexOf(d)+1)%dialogs.length]
  return <main className="narrow stack dialogues">
    <a className="text-button" href={link(d)}><ChevronLeft/>Dialogtraining</a>
    <section className="panel stack dialog-preview">
      <h1 tabIndex={-1} ref={title}>Gespräch abgeschlossen</h1>
      <p>{d.title} · {d.roles[role]}</p>
      <h2>{answers.filter(a=>a.confident).length} von 3 Antworten sicher</h2>
      <small>Deine Selbsteinschätzung. Jede Rolle zählt einmal täglich für dein Ziel.</small>
      <div className="row wrap">
        <CourseNext><a className="primary" href={link(d,other)}><ArrowLeftRight/>Rollen wechseln</a></CourseNext>
        <button className="secondary" onClick={restart}><RotateCw/>Erneut üben</button>
      </div>
    </section>
    <section className="panel stack">
      <h2>Deine drei Gesprächsziele</h2>
      {answers.map(a=><details key={a.index} open={!a.confident}>
        <summary>{a.confident?'Sicher':'Noch üben'} · {d.lines[a.index].goal}</summary>
        {a.text.trim()&&<p className="prewrap"><strong>Dein Text</strong> · {a.text}</p>}
        <p><strong>Beispiel</strong> · {d.lines[a.index].text}</p><p>{d.lines[a.index].tip}</p>
      </details>)}
      {import.meta.env.DEV&&localTutor&&<>
        <button className="secondary" onClick={()=>{
          prepareDialog(d,role,answers)
          location.hash='tutor/role/'+d.lesson+'/dialog-'+role
        }}><MessagesSquare/>Als Entwurf im KI-Tutor öffnen</button>
        <small>Das öffnet einen Entwurf mit der Situation und den Texten deiner Antworten. Erst beim Senden gehen sie an OpenAI und werden Teil des Chatverlaufs. Der KI-Tutor erhält kein Audio.</small>
      </>}
      <small>Im Lernfortschritt wird nur dein Ergebnis gespeichert.</small>
    </section>
    <div className="row between wrap"><a className="text-button" href={'#lesson/'+d.lesson+'/speaking'}>Zur Lektion</a>
      <a className="text-button" href={link(next)}>Nächste Situation<ArrowRight/></a></div>
  </main>
}

function Practice({dialog:d,role}:{dialog:Dialog;role:Role}){
  const {set}=useStudy()
  const [speed,pace]=useTempo()
  const [index,step]=useState(0)
  const [answers,save]=useState<Response[]>([])
  function advance(answer?:Response){
    const updated=answer?[...answers,answer]:answers
    if(index===5)set(s=>finishDialog(s,d,role,updated))
    save(updated)
    step(index+1)
  }
  if(index===6)return <Review dialog={d} role={role} answers={answers} restart={()=>{save([]);step(0)}}/>
  return <main className="narrow stack dialogues">
    <div className="row between wrap">
      <a href={link(d)} className="text-button"><ChevronLeft/>Dialogtraining</a>
      <PlaybackSpeed speed={speed} pace={pace}/>
    </div>
    <div className="dialog-intro">
      <small>Deine Rolle · {d.roles[role]} · Schritt {index+1} von 6</small>
      <h1>{d.title}</h1>
      <div className="dialog-progress" aria-hidden="true">{d.lines.map((_,i)=><span className={i<=index?'active':''} key={i}/>)}</div>
    </div>
    <details key={'context-'+index} className="dialog-context" open={index===0}>
      <summary>{index?'Situation und bisheriger Verlauf':'Situation'}</summary>
      <p>{d.scene}</p>
      {d.lines.slice(0,index).map((l,i)=><p key={i}><strong>{d.roles[i%2]}{i%2===role?' (Beispiel)':''}</strong> · {l.text}</p>)}
    </details>
    <Turn key={index} dialog={d} index={index} role={role} speed={speed} advance={advance}/>
    <small>Schließe alle sechs Schritte ab, um das Ergebnis zu speichern. Texte und Aufnahmen bleiben nur während der Übung verfügbar.</small>
  </main>
}

export default function Dialogs({start,side}:{start?:string;side?:string}){
  const {state}=useStudy()
  const chosen=dialogs.find(d=>d.lesson===start)
  if(chosen&&(side==='a'||side==='b'))return <Practice dialog={chosen} role={side==='a'?0:1}/>
  const filter=trackKeys.find(t=>t===start)??state.focus
  const available=dialogs.filter(d=>filter==='mix'||trackOf(d)===filter)
  const next=available.find(d=>roles.some(r=>!state.dialogs?.[roleKey(d.lesson,r)]))
  return <Setup dialog={chosen??next??available[0]}/>
}
