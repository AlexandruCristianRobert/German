import { useState } from 'react'
import { Download, Upload, Flame, BookOpen, Layers, Check } from 'lucide-react'
import { useStudy } from './store'
import { decode, finished, keyFor, localDay, offset, streak } from './learning'
import { deck, lessons, skills, steps, trackKeys, tracks } from './content'
import type { Skill } from './types'
import { LessonLink } from './Courses'
import { PlanLink } from './Home'
import { DialogLink, ReaderLink, SkillIcon } from './ui'
import { Offline } from './Offline'
import { results } from './check'

export function Progress(){
  const {state,now}=useStudy()
  const missed=lessons.flatMap(l=>steps(l).filter(k=>state.missed[keyFor(l,k)]).map(k=>({l,k})))
  const days=Array.from({length:14},(_,i)=>offset(now,i-13))
  const max=Math.max(state.goal,...days.map(d=>state.days[localDay(d)]??0))
  const drafts=lessons.filter(l=>state.drafts[l.id]?.trim()||state.writingOriginals?.[l.id])
  return <main className="narrow stack">
    <h1>Fortschritt</h1>
    <PlanLink/>
    {state.reader&&<div className="panel rows"><ReaderLink/></div>}
    {state.dialogs&&<div className="panel rows"><h2>{Object.keys(state.dialogs).length} Rollen geübt</h2><DialogLink/></div>}
    <a className="text-button" href="#check">{state.check?'B2-Kurzcheck · '+results(state.check.answers).score+' von 9 richtig · Auswertung ansehen':'B2-Kurzcheck starten'}</a>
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
    <section className="panel rows"><h2>Fehler und Wiederholungen</h2>
      {missed.length?missed.map(({l,k})=><LessonLink key={l.id+k} lesson={l} skill={k} repeat/>):
      <p className="muted">Keine offenen Aufgaben. Falsche Antworten und offene Selbstchecks erscheinen hier.</p>}
    </section>
    <section className="panel stack"><h2>Geübte Aufgaben</h2>
      {(Object.keys(skills) as Skill[]).map(skill=>{
        const pool=lessons.filter(l=>steps(l).includes(skill))
        const n=pool.filter(l=>state.done[keyFor(l,skill)]).length
        return <a className="row skillstat" key={skill} href={skill==='words'?'#words':'#practice/'+skill}>
          <SkillIcon skill={skill}/><strong>{skills[skill]}</strong><div className="bar grow"><span style={{width:(n/pool.length*100)+'%'}}/></div>{n} / {pool.length}</a>
      })}
    </section>
    {!!drafts.length&&<section className="panel stack"><h2>Deine Texte</h2>
      {drafts.map(l=><details key={l.id}><summary>{l.title}</summary><p className="prewrap">{state.drafts[l.id]}</p>
        {state.writingOriginals?.[l.id]&&<p><small>Erste Fassung zum Vergleichen gespeichert.</small></p>}
        <a className="text-button" href={'#drill/'+l.id+'/writing'}>Bearbeiten</a></details>)}</section>}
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
      if(file.size>3000000)throw Error()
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
      <small>Jeder bearbeitete Lektionsschritt zählt als eine Übung. Beim freien Wortschatztraining zählt jede Karte einzeln.</small>
      <label>Fokus für die Tageslektion<select value={state.focus} onChange={e=>{
        const focus=e.target.value as typeof state.focus;set(s=>({...s,focus}))
      }}><option value="mix">Abwechselnd alle Lernpfade</option>
        {trackKeys.map(t=><option key={t} value={t}>{tracks[t].full}</option>)}</select></label>
      <small className="row"><Check size={17}/> Änderungen werden direkt übernommen.</small>
    </section>
    <section className="panel stack">
      <h2>Deine Daten</h2>
      <p>Der Lernstand und deine Texte bleiben in diesem Browser. Die lokale App und GitHub Pages haben getrennte Speicher. Mit einer Sicherung kannst du deinen Stand übertragen.</p>
      <p>Die Sicherung enthält Lernstände, Entwürfe, erste Fassungen, SQL-Abfragen und YAML mit deinen Kommentaren. Gesprächsverläufe, Korrekturheft und Audioaufnahmen sind ausgenommen.</p>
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
