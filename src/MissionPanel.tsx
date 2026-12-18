import {useEffect, useRef} from 'react'
import {ArrowDown, ArrowRight, CheckCircle, Circle, CircleDashed, ListChecks, Plus, Square, Target} from 'lucide-react'
import {tracks, trackKeys} from './content'
import type {Debrief,Mission} from './missionTypes'
import {missions} from './missions'
import './mission.css'

export function MissionPicker({mission,busy,choose}:{mission:Mission;busy:boolean;choose:(id:string)=>void}){
  return <label>Situation<select disabled={busy} value={mission.id} onChange={e=>choose(e.target.value)}>
    {trackKeys.map(track=><optgroup key={track} label={tracks[track].title}>
      {missions.filter(m=>m.track===track).map(m=><option key={m.id} value={m.id}>{m.title}</option>)}
    </optgroup>)}
  </select></label>
}

export function MissionBrief({mission,started,insert,busy}:{mission:Mission;started:boolean;busy:boolean;insert:(s:string)=>void}){
  return <div className={'mission-brief '+mission.track}>
    <details key={started?'active':'start'} open={!started}>
      <summary><Target aria-hidden="true"/>{mission.title}</summary>
      <p>{mission.situation}</p>
      <strong className="mission-goals">Drei Ziele · {tracks[mission.track].title}</strong>
      <ol>{mission.goals.map(goal=><li key={goal}>{goal}</li>)}</ol>
    </details>
    <details>
      <summary>Satzanfänge zur Auswahl</summary>
      <small>Wähle einen Anfang und ergänze ihn vor dem Senden.</small>
      {mission.starters.map(start=><button type="button" className="row" key={start} disabled={busy}
        onClick={()=>insert(start.replace(/\s*…$/u,'')+' ')}><Plus aria-hidden="true" size={17}/>{start}</button>)}
    </details>
  </div>
}

const labels={met:'Erreicht',partial:'Teilweise erreicht',open:'Offen'}
const marks={met:CheckCircle,partial:CircleDashed,open:Circle}
type ReportProps={mission:Mission;report:Debrief;fresh?:boolean;resume?:()=>void;busy:boolean}
export function AssessmentPanel({mission,report,fresh=false,resume,busy}:ReportProps){
  const summary=useRef<HTMLElement>(null)
  const panel=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    if(!fresh)return
    summary.current?.focus({preventScroll:true})
    summary.current?.scrollIntoView({block:'start'})
  },[fresh])
  return <details className="mission-report" ref={panel} open={fresh}>
    <summary ref={summary}>Auswertung · {report.goals.filter(g=>g.status==='met').length} von 3 Zielen erreicht</summary>
    <div className="stack">
      <small>KI-Einschätzung zu {report.rounds===1?'deinem letzten Beitrag':'deinen letzten '+report.rounds+' Beiträgen'} · Keine Prüfungsnote</small>
      <p><strong>Das ist dir gelungen</strong><br/>{report.strength}</p>
      <ol>{report.goals.map((goal,i)=>{
        const Icon=marks[goal.status]
        return <li key={i}>
          <div className={'row mark-'+goal.status}><Icon size={18} aria-hidden="true"/>{labels[goal.status]}</div>
          <strong>{mission.goals[i]}</strong>
          {goal.quote&&<blockquote>„{goal.quote}“</blockquote>}
          <p>{goal.tip}</p>
        </li>
      })}</ol>
      <p><strong>Sprachlicher Tipp</strong><br/>{report.language}</p>
      <div className="stack mission-challenge">
        <strong>Dein nächster Versuch</strong>
        <p>{report.challenge}</p>
        {resume&&<button type="button" className="secondary" disabled={busy} onClick={()=>{
          if(panel.current)panel.current.open=false
          resume()
        }}>Im Gespräch ausprobieren<ArrowDown/></button>}
      </div>
    </div>
  </details>
}

type FeedbackProps={mission:Mission;report?:Debrief;rounds:number;busy:boolean;reviewing:boolean
  fresh:boolean;request:()=>void;cancel:()=>void;resume:()=>void}
export function RequestFeedback({mission,report,rounds,busy,reviewing,fresh,request,cancel,resume}:FeedbackProps){
  const action=useRef<HTMLButtonElement>(null)
  const prior=useRef(false)
  useEffect(()=>{
    if(reviewing||prior.current&&!report)action.current?.focus({preventScroll:true})
    prior.current=reviewing
  },[reviewing,report])
  if(report)return <AssessmentPanel mission={mission} report={report} fresh={fresh} resume={resume} busy={busy}/>
  return <div className="row wrap between mission-request" onKeyDown={e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()}}>
    {reviewing?<><span role="status">Codex prüft deine drei Gesprächsziele …</span>
      <button key="cancel" className="secondary" type="button" ref={action} onClick={cancel}><Square/>Auswertung abbrechen</button></>:<>
      <small id="assessment-disclosure" className="grow">
        {rounds===1?'Die letzte Gesprächsrunde geht':'Die letzten '+rounds+' Gesprächsrunden gehen'} zur Auswertung an OpenAI. Ungesendeter Text bleibt hier.
      </small>
      <button key="review" ref={action} type="button" className="secondary" aria-describedby="assessment-disclosure" disabled={busy} onClick={request}>
        <ListChecks/>Auswertung anfordern
      </button>
    </>}
  </div>
}

export function MissionLink({open,busy}:{open:()=>void;busy:boolean}){
  return <button className="row mission-link" disabled={busy} onClick={open}>
    <Target aria-hidden="true"/>
    <span className="grow"><strong>Mit Gesprächszielen üben</strong>
      <small>{missions.length} Situationen aus Alltag, Programmierung und DevOps mit persönlicher Auswertung</small>
    </span>
    <ArrowRight aria-hidden="true"/>
  </button>
}
