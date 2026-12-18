import { useLayoutEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, BookOpen, Check, ChevronLeft, Headphones, MessagesSquare, RotateCcw } from 'lucide-react'
import { findLesson, tracks } from './content'
import { incidents, type Incident } from './content/incidents'
import { GermanKeys } from './GermanKeys'
import { CaseNotes, TraceSelection } from './IncidentEvidence'
import { blocker, draftFor, updateIncident, wordCount, type IncidentAction } from './incidentLogic'
import { incidentLimits, type IncidentDraft } from './incidentTypes'
import { localDay } from './learning'
import { Player } from './Media'
import { useStudy } from './store'
import { localTutor } from './ui'
import './incident.css'

type Action=(action:IncidentAction)=>void
type Work={task:Incident;draft:IncidentDraft;act:Action}
type WritingField=keyof typeof incidentLimits
const steps=['Belege auswählen','Daten deuten','Einschätzung schreiben','Neue Meldung','Fall übergeben']
const prompts={
  observation:['Beobachtung','Den Messwerten zufolge …'],
  hypothesis:['Vermutung','Eine mögliche Erklärung wäre, dass …'],
  note:['Übergabe ans Team','Zunächst sah es so aus, als ob …'],
}
const criteria=[
  'Ich belege meine Beobachtung mit einem konkreten Messwert.',
  'Ich erkläre, was sich durch die neue Meldung geändert hat und was offenbleibt.',
  'Ich sage, wer als Nächstes was prüft.',
]

function Editor({draft,field,act}:Omit<Work,'task'>&{field:WritingField}){
  const editor=useRef<HTMLTextAreaElement>(null)
  const [label,placeholder]=prompts[field]
  const change=(text:string)=>act({type:'write',field,text})
  const count=wordCount(draft[field])
  const id='incident-'+field
  return <div className="incident-editor">
    <label htmlFor={id}>{label}</label>
    <textarea id={id} ref={editor} lang="de" rows={field==='note'?7:3} maxLength={incidentLimits[field]} value={draft[field]}
      aria-describedby={id+'-count'} placeholder={placeholder} onChange={e=>change(e.target.value)}/>
    <div className="row wrap between">
      <GermanKeys editor={editor} change={change}/>
      <small id={id+'-count'}>{count} {count===1?'Wort':'Wörter'} · mindestens {field==='note'?20:5} · ohne Zahlen</small>
    </div>
  </div>
}

function Decision({task,draft,act}:Work){
  const first=draft.stage===1
  const key=first?'initial':'revised'
  const {options,prompt}=task[key]
  return <>
    {!first&&<>
      <div className="row"><Headphones size={20}/><strong>Sprachnachricht von Sven</strong></div>
      <Player file={'einsatz-'+task.id}/>
      <details><summary>Transkript anzeigen</summary><p>{task.update}</p></details>
    </>}
    <fieldset className="incident-decision">
      <legend>{prompt}</legend>
      {options.map((option,i)=><label key={i} className={'row'+(draft[key]===i?' selected':'')}>
        <input type="radio" name={key} checked={draft[key]===i} onChange={()=>act({type:'choose',index:i})}/>
        <span>{option}</span>
      </label>)}
    </fieldset>
  </>
}

function Handover({task,draft,act,next}:Work&{next:string}){
  const {now}=useStudy()
  const [review,toggle]=useState<{version:string;marks:boolean[]}>()
  const version=JSON.stringify([draft.observation,draft.hypothesis,draft.note])
  const model=useRef<HTMLHeadingElement>(null)
  const saved=useRef<HTMLDivElement>(null)
  const today=draft.day===localDay(now)
  const warning=blocker(task,draft)
  const marks=review?.version===version?review.marks:undefined
  function compare(){
    toggle({version,marks:criteria.map(()=>false)})
    requestAnimationFrame(()=>model.current?.focus())
  }
  return <>
    <div className="feedback good"><strong>Neue Einschätzung</strong><p>{task.revised.why}</p></div>
    <p>Schreibe der nächsten Schicht eine Nachricht mit etwa 25 bis 70 Wörtern. Was habt ihr zuerst vermutet? Was wisst ihr jetzt? Wer prüft als Nächstes was?</p>
    <details><summary>Redemittel für diesen Fall</summary>
      <ul>{task.terms.map(term=><li key={term}>{term}</li>)}</ul>
    </details>
    <Editor field="note" draft={draft} act={act}/>
    {warning&&draft.note.trim()&&<small>{warning}</small>}
    {!marks?<button disabled={!!warning} className="secondary" onClick={compare}>Mit Beispiel vergleichen</button>:<>
      <div className="soft"><h3 ref={model} tabIndex={-1}>Eine mögliche Übergabe</h3><p>{task.model}</p></div>
      <h3>Dein Selbstcheck</h3>
      <p>Vergleiche den Inhalt mit deiner Nachricht. Du kannst sie oben überarbeiten. Danach beginnt der Selbstcheck von vorn.</p>
      {criteria.map((criterion,i)=><label key={criterion} className="row checkbox">
        <input type="checkbox" checked={marks[i]} onChange={()=>toggle({version,marks:marks.map((m,j)=>j===i?!m:m)})}/>{criterion}
      </label>)}
      {!today&&<button className="primary" disabled={!marks.every(Boolean)} onClick={()=>{
        act({type:'finish',marks})
        requestAnimationFrame(()=>saved.current?.focus())
      }}>Übergabe abschließen<Check/></button>}
    </>}
    {today&&<>
      <div tabIndex={-1} ref={saved} className="feedback good" role="status">Dieser Fall zählt heute schon für dein Tagesziel. Deine Texte kannst du weiter bearbeiten.</div>
      <a className="primary" href={next}>Nächster Fall<ArrowRight/></a>
    </>}
  </>
}

function Scenario({task,next}:{task:Incident;next:string}){
  const {state,set}=useStudy()
  const draft=draftFor(state,task)
  const {stage}=draft
  const [tried,check]=useState<IncidentDraft>()
  const error=tried===draft?blocker(task,draft):''
  const title=useRef<HTMLHeadingElement>(null)
  const lastStage=useRef(stage)
  useLayoutEffect(()=>{
    if(lastStage.current===stage)return
    lastStage.current=stage
    const overview=stage===1?'incident-proofs':stage===2?'incident-chart':null
    const target=stage===0?document.querySelector<HTMLElement>('main h1'):
      overview?document.getElementById(overview):title.current
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'start'})
  },[stage])
  const lesson=findLesson(task.lesson)!
  function act(action:IncidentAction){
    set(s=>updateIncident(s,task,draft,action))
  }
  function advance(){
    if(blocker(task,draft))check(draft)
    else act({type:'advance'})
  }
  const first=stage===0
  return <>
    <div className="case-progress">
      <div className="row between wrap">
        <strong>Schritt {stage+1} von 5 · {steps[stage]}</strong>
        <small>{tracks[lesson.track].title} · Übungsdaten</small>
      </div>
      <div aria-hidden="true">{steps.map((step,i)=><span className={i<=stage?'active':''} key={step}/>)}</div>
    </div>
    <div className="incident-grid">
      <CaseNotes task={task} draft={draft}/>
      {first?<TraceSelection task={task} draft={draft} error={error} pick={index=>act({type:'select',index})} advance={advance}/>:
        <section className="panel stack incident-current" key={stage}>
          <h2 tabIndex={-1} ref={title}>{steps[stage]}</h2>
          {stage===1&&<p className="feedback good">Alle Belege stimmen. Welche Schlüsse lassen sie zu?</p>}
          {stage===1||stage===3?<Decision task={task} draft={draft} act={act}/>:stage===2?<>
            <p>Trenne die Messung von deiner Erklärung. Nenne eine Zahl und formuliere die vermutete Ursache vorsichtig.</p>
            <Editor field="observation" draft={draft} act={act}/>
            <Editor field="hypothesis" draft={draft} act={act}/>
            <details><summary>Wie drücke ich Unsicherheit aus?</summary>
              <p>„Es könnte daran liegen, dass …“ leitet eine mögliche Erklärung ein. „Ob …, lässt sich noch nicht sagen“ macht deutlich, was du erst prüfen musst.</p>
            </details>
          </>:<Handover task={task} draft={draft} next={next} act={act}/>}
          {error&&<div role="alert" className="feedback review">{error}</div>}
          {stage!==4&&<button className="primary" onClick={advance}>{stage===2?'Neue Meldung öffnen':'Einschätzung prüfen'}<ArrowRight/></button>}
          {localTutor&&stage>=3&&<a href={'#tutor/'+lesson.track+'/'+lesson.id+'/einsatz-'+task.id} className="text-button"><MessagesSquare/>Fall mit KI besprechen</a>}
        </section>}
    </div>
    <div className="row between wrap">
      <a className="text-button" href={'#drill/'+task.lesson+'/lab'}><BookOpen/>Zur Aufgabe „{lesson.title}“</a>
      {!first&&<button className="text-button" onClick={()=>{
        if(confirm('Auswahl und Entscheidungen zurücksetzen? Deine Texte und dein Tagesziel bleiben erhalten.'))act({type:'restart'})
      }}><RotateCcw/>Fall neu beginnen</button>}
    </div>
    <small>Auswahl und Texte bleiben in diesem Browser. Die Daten und Entscheidungen werden automatisch geprüft. Deine Texte bewertest du selbst.</small>
  </>
}

export default function IncidentLab({exercise}:{exercise?:string}){
  const {state,now}=useStudy()
  const done=incidents.filter(t=>state.incidents?.[t.id]?.day===localDay(now))
  const [task]=useState(()=>incidents.find(t=>t.id===exercise)??incidents.find(t=>!done.includes(t))??incidents[0])
  const next=incidents[(incidents.indexOf(task)+1)%incidents.length]
  return <main className="stack incident-lab">
    <div className="row between wrap">
      <a className="text-button" href="#practice/lab"><ChevronLeft/>Code &amp; DevOps</a>
      <small>Heute {done.length} von {incidents.length} Fällen</small>
    </div>
    <div className="row between wrap incident-picker">
      <h1 tabIndex={-1} className="row"><Activity/>Störungsanalyse</h1>
      <select aria-label="Fall auswählen" value={task.id} onChange={e=>{location.hash='einsatz/'+e.target.value}}>
        {incidents.map((t,i)=><option value={t.id} key={t.id}>{i+1}. {t.title}{done.includes(t)?' (heute geübt)':''}</option>)}
      </select>
    </div>
    <Scenario task={task} next={'#einsatz/'+next.id}/>
  </main>
}
