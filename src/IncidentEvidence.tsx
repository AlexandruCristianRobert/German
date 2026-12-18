import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import type { Incident } from './content/incidents'
import type { IncidentDraft } from './incidentTypes'

type Evidence={task:Incident;draft:IncidentDraft}
type Selection=Evidence&{pick:(index:number)=>void;advance:()=>void;error:string}

export function TraceSelection({task,draft,pick,advance,error}:Selection){
  const {selected}=draft
  const wrong=selected.filter(n=>!task.rows[n].relevant)
  const target=task.rows.filter(row=>row.relevant).length
  return <section className="panel stack incident-rows" aria-labelledby="incident-evidence">
    <div className="row between wrap">
      <h3 id="incident-evidence">Messprotokoll</h3>
      <span className="badge" aria-live="polite">{selected.length} markiert · gesucht {target}</span>
    </div>
    <div role="group" aria-labelledby="incident-evidence">
      <div className="trace-line trace-head" aria-hidden="true">
        <span>Nr.</span>{task.columns.map(name=><span key={name}>{name}</span>)}
      </div>
      {task.rows.map(({cells},i)=><label className={'trace-line'+(selected.includes(i)?' selected':'')} key={i}>
        <span className="row">
          <input type="checkbox" checked={selected.includes(i)} onChange={()=>pick(i)}
            aria-label={'Zeile '+(i+1)+' · '+cells.map((value,j)=>task.columns[j]+' '+value).join(' · ')}/>
          {i+1}
        </span>
        {cells.map((value,j)=><span key={j}><small aria-hidden="true">{task.columns[j]}</small>{value}</span>)}
      </label>)}
    </div>
    {error&&<div role="alert" className="feedback review">
      <strong>{error}</strong>
      {wrong.map(i=><p key={i}>Zeile {i+1} · {task.rows[i].why}</p>)}
    </div>}
    <div className="row between wrap">
      <button className="primary" onClick={advance} disabled={!selected.length}>Auswahl prüfen<ArrowRight/></button>
      {selected.length>target&&<small>Du hast zu viele Zeilen markiert.</small>}
    </div>
    <details><summary>Hinweis zur Auswahl</summary><p>{task.hint}</p></details>
  </section>
}

function Comparison({task}:{task:Incident}){
  const [percent,showPercent]=useState(true)
  const quote=task.id==='quote'
  const chart=task.rows.filter(row=>row.relevant).map(({cells:[a,b,c,d]})=>{
    if(quote){
      const value=percent?Number(d)*100/Number(c):Number(d)
      return {title:a+' Uhr',value,label:value.toLocaleString('de')+(percent?' %':' Fehler')}
    }
    if(task.id==='wiederholung')return {title:c+' · '+d,value:parseFloat(a),label:a}
    const [title,label]=d.split(' · ')
    return {title:b+' · '+title,value:parseFloat(label.replace(',','.')),label}
  })
  const max=Math.max(...chart.map(row=>row.value))
  return <div className="trace-comparison">
    <div className="row between wrap">
      <h3 id="incident-chart" tabIndex={-1}>{quote?'Fehler an der Kasse':task.id==='buchung'?'Dauer je Aufruf':'Zeit seit Testbeginn'}</h3>
      {quote&&<div className="trace-unit" role="group" aria-label="Messgröße">
        <button aria-pressed={percent} onClick={()=>showPercent(true)}>Anteil</button>
        <button aria-pressed={!percent} onClick={()=>showPercent(false)}>Anzahl</button>
      </div>}
    </div>
    <div aria-live="polite">{chart.map(row=><div key={row.title}>
      <div className="row between"><span>{row.title}</span><strong>{row.label}</strong></div>
      <div className="bar"><span style={{width:(100*row.value/max)+'%'}}/></div>
    </div>)}</div>
    <p>{task.initial.why}</p>
  </div>
}

export function CaseNotes({task,draft}:Evidence){
  const {stage}=draft
  return <section className="panel stack case-notes">
    <div><small>Ausgangslage</small><h2>{task.title}</h2></div>
    <p>{task.intro}</p>
    {!stage?<div className="soft"><strong>Dein Auftrag</strong><p>{task.task}</p></div>:<>
      {stage>=2&&<Comparison task={task}/>}
      <details open={stage===1}>
        <summary id="incident-proofs">Deine Belege ({draft.selected.length})</summary>
        {task.rows.map(({cells,why},i)=>draft.selected.includes(i)&&<div className="trace-proof" key={i}>
          <div className="row"><Check size={16}/><strong>Zeile {i+1}</strong></div>
          <p>{cells.join(' · ')}</p>
          <small>{why}</small>
        </div>)}
      </details>
      {stage>=3&&<div className="soft">
        <h3>Deine erste Einschätzung</h3>
        <p className="prewrap">{draft.observation}</p>
        <p className="prewrap">{draft.hypothesis}</p>
      </div>}
      {stage===4&&<details><summary>Nachricht von Sven nachlesen</summary><p>{task.update}</p></details>}
    </>}
    {stage<4&&draft.note.trim()&&<details><summary>Gespeicherte Übergabe</summary><p className="prewrap">{draft.note}</p></details>}
  </section>
}
