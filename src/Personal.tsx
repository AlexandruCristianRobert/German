import { CourseLink } from './CourseLink'
import { lazy, Suspense, useState } from 'react'
import { Download, Upload, CalendarDays, BookPlus, Flame, BookOpen, Layers, Check, ScanText, Blocks, Mic, ChevronRight } from 'lucide-react'
import { useStudy } from './store'
import { decode, dueCards, finished, keyFor, localDay, offset, streak } from './learning'
import { deck, lessons, skills, steps, trackKeys, tracks } from './content'
import type { Skill } from './types'
import { LessonLink } from './Courses'
import { PlanLink } from './Home'
import { DialogLink, GrammarLink, ReaderLink, SkillIcon } from './ui'
import { Offline } from './Offline'
import { results } from './check'
import './resume.css'

const ResumeWork=lazy(()=>import('./ResumeWork'))

function Reviews(){
  const {state,now}=useStudy()
  const time=now.getTime()
  const due=[
    {label:'Karteikarten',href:'#words/due',Icon:Layers,count:dueCards(state,time).length},
    {label:'Eigene Karten',href:'#eigen/faellig',Icon:BookPlus,count:(state.own??[]).filter(c=>c.review&&c.review.due<=time).length},
    {label:'Satzbau',href:'#syntax/mix',Icon:Blocks,count:Object.values(state.syntax??{}).filter(m=>m.due<=time).length},
    {label:'Fehlersuche',href:'#grammatik/mix',Icon:ScanText,count:Object.values(state.grammatik??{}).filter(m=>m.due<=time).length},
    {label:'Sprechtraining',href:'#shadow/mix',Icon:Mic,count:Object.values(state.shadow??{}).filter(m=>m.due<=time).length},
  ].filter(item=>item.count>0)
  const missed=lessons.flatMap(l=>steps(l).filter(k=>state.missed[keyFor(l,k)])
    .map(k=><LessonLink key={keyFor(l,k)} lesson={l} skill={k} repeat/>))
  return <section className="panel rows progress-reviews" aria-labelledby="review-heading">
    <h2 id="review-heading">Fehler und Wiederholungen</h2>
    {!!due.length&&<div className="review-links">
      {due.map(({label,href,Icon,count})=><a className="row" href={href} key={href}>
        <Icon size={20} aria-hidden="true"/>
        <span className="grow"><strong>{label}</strong><small>{count} fällig</small></span>
        <ChevronRight size={17} aria-hidden="true"/>
      </a>)}
    </div>}
    {missed.slice(0,2)}
    {missed.length>2&&<details>
      <summary>Weitere Aufgaben aus Lektionen ({missed.length-2})</summary>
      {missed.slice(2)}
    </details>}
    {!missed.length&&!due.length&&<p className="muted">Keine offenen Aufgaben zum Wiederholen.</p>}
  </section>
}

export function Progress(){
  const {state,now}=useStudy()
  const days=Array.from({length:14},(_,i)=>offset(now,i-13))
  const max=Math.max(state.goal,...days.map(d=>state.days[localDay(d)]??0))
  const hasWork=Object.values(state.drafts).some(t=>t.trim())||Object.keys(state.writingOriginals??{}).length>0||
    Object.values(state.reader??{}).some(r=>r.responses.length||r.draft.trim())||
    Object.keys(state.sql??{}).length>0||Object.keys(state.yaml??{}).length>0||Object.keys(state.git??{}).length>0||
    Object.keys(state.javascript??{}).length>0||!!state.radio||Object.keys(state.talks??{}).length>0
  return <main className="narrow stack">
    <h1>Fortschritt</h1>
    <PlanLink/>
    {state.course&&<CourseLink/>}
    <Reviews/>
    {(state.own?.some(c=>c.review)||Object.keys(state.reviews).length>0)&&<a className="panel row" href="#words/termine">
      <CalendarDays/><span className="grow"><strong>Wiederholungsplan</strong>
        <p className="muted">Fällige Ausdrücke schreiben und die nächsten sieben Tage ansehen</p></span><ChevronRight/>
    </a>}
    {hasWork&&<Suspense fallback={<p role="status">Gespeicherte Aufgaben werden geladen …</p>}><ResumeWork/></Suspense>}
    <div className="numbers">
      <div className="panel"><Flame/><b>{streak(state,now)}</b>Tage in Folge</div>
      <div className="panel"><BookOpen/><b>{lessons.filter(l=>finished(state,l)).length} / {lessons.length}</b>Lektionen fertig</div>
      <div className="panel"><Layers/><b>{deck.filter(c=>state.reviews[c.id]).length} / {deck.length}</b>Karten geübt</div>
    </div>
    <section className="panel stack">
      <h2>Übungen der letzten 14 Tage</h2>
      <div className="activity">{days.map(d=>{
        const n=state.days[localDay(d)]??0
        return <div key={localDay(d)} aria-label={d.toLocaleDateString('de')+' · '+n+' Übungen'}>
          <span>{n}</span><div style={{height:Math.max(3,76*n/max)}}/><small>{d.getDate()}.</small></div>
      })}</div>
    </section>
    <a className="text-button" href="#check">{state.check?'B2-Kurzcheck · '+results(state.check.answers).score+' von 9 richtig · Auswertung ansehen':'B2-Kurzcheck starten'}</a>
    {state.grammatik&&<section className="panel rows">
      <h2>Grammatikfehler erkennen</h2>
      <p className="muted">{Object.values(state.grammatik).filter(m=>m.score===3).length} von {Object.keys(state.grammatik).length} geübten Aufgaben zuletzt auf Anhieb gelöst.</p>
      <GrammarLink/>
    </section>}
    {!!state.own?.length&&<a href="#eigen" className="row panel">
      <BookPlus/><span className="grow"><strong>Eigene Karten</strong>
      <p className="muted">{state.own.filter(c=>c.review).length} von {state.own.length} geübt</p></span><ChevronRight/>
    </a>}
    {state.reader&&<div className="panel rows"><ReaderLink/></div>}
    {state.dialogs&&<div className="panel rows"><h2>{Object.keys(state.dialogs).length} Rollen geübt</h2><DialogLink/></div>}
    <section className="panel stack"><h2>Geübte Aufgaben</h2>
      {(Object.keys(skills) as Skill[]).map(skill=>{
        const pool=lessons.filter(l=>steps(l).includes(skill))
        const n=pool.filter(l=>state.done[keyFor(l,skill)]).length
        return <a className="row skillstat" key={skill} href={skill==='words'?'#words':'#practice/'+skill}>
          <SkillIcon skill={skill}/><strong>{skills[skill]}</strong><div className="bar grow"><span style={{width:(n/pool.length*100)+'%'}}/></div>{n} / {pool.length}</a>
      })}
    </section>
  </main>
}

export function Settings(){
  const {state,set,restore}=useStudy()
  const [message,notify]=useState('')
  function backup(){
    const a=document.createElement('a')
    a.download='sprachwerk-'+localDay()+'.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  async function importData(file:File){
    try{
      if(file.size>16*1024*1024){notify('Die Sicherung ist größer als 16 MB. Dein Stand bleibt erhalten.');return}
      const data=decode(await file.text())
      if(confirm('Aktuellen Lernstand und Entwürfe durch diese Sicherung ersetzen?')){
        restore(data)
        notify('Sicherung eingelesen.')
      }
    }catch{notify('Diese Datei ist keine gültige Sprachwerk-Sicherung. Dein Stand bleibt erhalten.')}
  }
  return <main className="narrow stack">
    <h1>Einstellungen</h1>
    <section className="panel stack">
      <label>Wie möchtest du begrüßt werden?
        <input value={state.name} placeholder="Vorname (optional)" maxLength={32} onChange={e=>{
          const name=e.target.value;set(s=>({...s,name}))
        }}/>
      </label>
      <label>Tagesziel<select value={state.goal} onChange={e=>{const goal=Number(e.target.value);set(s=>({...s,goal}))}}>
        {[3,5,8,12].map(n=><option value={n} key={n}>{n} Übungen</option>)}</select></label>
      <small>Jeder bearbeitete Lektionsschritt zählt als eine Übung. Für jede Lernkarte zählen die Selbsteinschätzung und die Satzübung jeweils einmal pro Tag. Bei eigenen Karten gilt der Tagespunkt für beide Übungsformen zusammen.</small>
      <label>Fokus für die Tageslektion<select value={state.focus} onChange={e=>{
        const focus=e.target.value as typeof state.focus;set(s=>({...s,focus}))
      }}><option value="mix">Abwechselnd alle Lernpfade</option>
        {trackKeys.map(t=><option key={t} value={t}>{tracks[t].full}</option>)}</select></label>
      <small className="row"><Check size={17}/> Änderungen werden direkt übernommen.</small>
    </section>
    <section className="panel stack">
      <h2>Deine Daten</h2>
      <p>Der Lernstand und deine Texte bleiben in diesem Browser. Die lokale App und GitHub Pages haben getrennte Speicher. Mit einer Sicherung kannst du deinen Stand übertragen.</p>
      <p>Die Sicherung enthält Lernstände, den zuletzt geöffneten Kursschritt, eigene Sätze aus dem B2-Kurs, eigene Karten mit Beispielen, angeheftete Übungen, Entwürfe, erste Fassungen, Stichpunkte und Selbstchecks für Kurzvorträge, Notizen und Antworten im Hörstudio, SQL-Abfragen, JavaScript-Entwürfe, YAML mit Kommentaren sowie Git-Übungsschritte und Teamnachrichten. Gesprächsverläufe, Korrekturheft und Audioaufnahmen sind ausgenommen.</p>
      <div className="row wrap">
        <button className="primary" onClick={backup}><Download/>Sicherung laden</button>
        <label className="secondary file"><Upload/>Sicherung einlesen<input type="file" accept=".json" onChange={e=>{
          const file=e.target.files?.[0];if(file)importData(file);e.target.value=''
        }}/></label>
      </div>
      <p role="status">{message}</p>
    </section>
    {import.meta.env.PROD&&<Offline/>}
    <a className="text-button" href="#home">Zurück zu Heute</a>
  </main>
}
