import {useEffect, useRef, useState} from 'react'
import {ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, RotateCw} from 'lucide-react'
import {trackKeys, tracks} from './content'
import {localDay, type State} from './learning'
import {useStudy} from './store'
import type {OwnCard} from './ownTypes'
import {PlannedOwn} from './OwnPractice'
import {RecallPrompt} from './Recall'
import {batch, overview, type Entry} from './reviewQueue'
import './reviewPlanner.css'

const count=(n:number)=>n===1?'1 Karte':n+' Karten'
const label=(entry:Entry)=>entry.kind==='own'?'Eigene Karte':entry.card.lesson.title
const cue=(entry:Entry)=>entry.kind==='own'?entry.card.meaning:entry.card.en
const dateTime=(due:number)=>new Date(due).toLocaleString('de-DE',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const slot=(due:number,now:Date)=>due<=now.getTime()?'Fällig':
  new Date(due).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})+' Uhr'

type Outcome='ok'|'practice'|'skip'
type Result={outcome:Outcome;card?:OwnCard}
function Practice({queue,exit}:{queue:Entry[];exit:()=>void}){
  const {state}=useStudy()
  const [results,add]=useState<Result[]>([])
  const index=results.length
  const entry=queue[index]
  const title=useRef<HTMLHeadingElement>(null)
  const removed=(item:Entry)=>item.kind==='own'&&!state.own?.some(c=>c.id===item.card.id)
  const missing=entry&&removed(entry)
  useEffect(()=>{
    if(!entry||missing){
      title.current?.focus({preventScroll:true})
      window.scrollTo(0,0)
    }
  },[entry,missing])
  function advance(outcome:Outcome,card?:OwnCard){
    add(items=>items.length===index?[...items,{outcome,card}]:items)
  }
  const scores=results.map(({outcome,card})=>{
    if(!card)return outcome
    const saved=state.own?.find(c=>c.id===card.id)
    if(!saved)return 'removed'
    if(saved.term!==card.term||saved.meaning!==card.meaning||saved.gap!==card.gap)return 'changed'
    return outcome
  })
  const done=scores.filter(r=>r==='ok'||r==='practice')
  return <main className="narrow stack recall review-planner">
    <div className="row wrap between">
      <button className="text-button" onClick={exit}><ChevronLeft/>Zum Wiederholungsplan</button>
      {entry&&<small>Karte {index+1} von {queue.length}</small>}
    </div>
    <h1 tabIndex={-1} ref={title}>{entry?'Aktiv wiederholen':'Deine Auswertung'}</h1>
    {!entry?<section className="stack panel">
      <h2>{done.length?done.filter(r=>r==='ok').length+' von '+done.length+' selbstständig gelöst':'Keine Karten bewertet'}</h2>
      <p>Für „selbstständig“ zählt der erste Versuch ohne Hilfe. Während der kurzen Wartezeit festigst du deine Antwort. Eine eigene Karte braucht außerdem deine Einschätzung „Gewusst“ oder „Leicht“.</p>
      <ul className="review-list">{queue.map((item,i)=><li className="row" key={item.card.id}>
        {scores[i]==='ok'?<Check aria-hidden="true"/>:<RotateCw aria-hidden="true"/>}
        <div className="grow">
          <strong>{item.kind==='lesson'?item.card.de:removed(item)?'Karte entfernt':scores[i]==='changed'?'Karte geändert':results[i].card?.term}</strong>
          <small>{scores[i]==='ok'?'Selbstständig gelöst':scores[i]==='practice'?'Noch üben':'Nicht gewertet'}</small>
        </div>
      </li>)}</ul>
      <button className="primary" onClick={exit}>Zurück zum Plan<ArrowRight/></button>
    </section>:missing?<div className="panel stack">
      <p role="status">Die Karte wurde entfernt.</p>
      <button className="primary" onClick={()=>advance('skip')}>Weiter<ArrowRight/></button>
    </div>:entry.kind==='own'?
      <PlannedOwn key={entry.card.id} card={entry.card} round={false} advance={(first,card)=>advance(first?'ok':'practice',card)}/>:
      <RecallPrompt key={entry.card.id} card={entry.card} last={index===queue.length-1}
        onNext={result=>advance(result.outcome==='independent'?'ok':'practice')}/>}
  </main>
}

function Details({items,open}:{items:Entry[];open:(items:Entry[])=>void}){
  const {now}=useStudy()
  const [limit,more]=useState(8)
  const later=items[0]?.due>now.getTime()
  if(!items.length)return <p className="muted">An diesem Tag steht keine Wiederholung an.</p>
  return <>
    <div className="row between wrap">
      <small>{later?'Beim frühen Üben bleibt der Termin nach einer richtigen Antwort erhalten.':'Wähle eine Karte zum Üben. Die Lösung bleibt zunächst verdeckt.'}</small>
      {later&&<button className="secondary" id="repeat-early" onClick={()=>open(batch(items))}>{count(Math.min(6,items.length))} vorzeitig üben<ArrowRight/></button>}
    </div>
    <ul className="review-list">{items.slice(0,limit).map(entry=><li key={entry.card.id}>
      <button className="row" id={'repeat-'+entry.card.id} onClick={()=>open([entry])}>
        <span className="grow">
          <small>{label(entry)}{entry.weak?' · Noch üben':''}</small>
          <strong lang={entry.kind==='lesson'?'en':undefined}>{cue(entry)}</strong>
        </span>
        <span className="review-time">{slot(entry.due,now)}</span>
        <ChevronRight size={18}/>
      </button>
    </li>)}</ul>
    {items.length>limit&&<button className="secondary" onClick={()=>more(limit+12)}>Weitere Karten anzeigen</button>}
  </>
}

export default function ReviewPlanner(){
  const {state,now}=useStudy()
  const [focus,choose]=useState<State['focus']>('mix')
  const [selected,select]=useState('')
  const [queue,start]=useState<Entry[]>()
  const [recent,remember]=useState<string[]>([])
  const heading=useRef<HTMLHeadingElement>(null)
  const origin=useRef('')
  function open(items:Entry[]){
    origin.current=document.activeElement?.id??''
    start(items)
    window.scrollTo(0,0)
  }
  function exit(){
    start(undefined)
    requestAnimationFrame(()=>{
      const button=document.getElementById(origin.current)
      if(button)button.focus()
      else{
        heading.current?.focus({preventScroll:true})
        window.scrollTo(0,0)
      }
    })
  }
  if(queue)return <Practice queue={queue} exit={exit}/>
  const {days,due,list,weak,next}=overview(state,now,focus)
  const peak=Math.max(1,...days.map(day=>day.items.length))
  const active=days.find(d=>localDay(d.date)===selected)??days[0]
  const personal=due.filter(e=>e.kind==='own').length
  const attempts=weak.filter(e=>e.kind==='lesson'&&state.recall?.[e.card.id]?.independent===false)
  function practiseWeak(items:Entry[]){
    // Keep an immediate retry from hiding the rest of the pending set.
    const unseen=items.filter(e=>!recent.includes(e.card.id))
    const next=batch(unseen.length?unseen:items)
    remember(old=>[...(unseen.length?old:[]),...next.map(e=>e.card.id)])
    open(next)
  }
  const unseenWeak=weak.filter(e=>!recent.includes(e.card.id))
  const first=due.length>0
  return <main className="narrow stack review-planner">
    <a className="text-button" href="#words"><ChevronLeft/>Wortschatz</a>
    <div className="row wrap between">
      <h1 ref={heading} tabIndex={-1}>Wiederholungsplan</h1>
      <select aria-label="Lernpfad im Wiederholungsplan" value={focus} onChange={e=>{
        choose(e.target.value as State['focus']);select('')
      }}>
        <option value="mix">Alle Lernpfade</option>
        {trackKeys.map(t=><option key={t} value={t}>{tracks[t].title}</option>)}
      </select>
    </div>
    <section className="panel review-now row between wrap">
      <div className="grow">
        <h2 className="row"><Clock3/>{first?count(due.length)+' jetzt fällig':list.length?'Gerade nichts fällig':'Noch keine Termine'}</h2>
        <p>{first?[due.length>personal&&count(due.length-personal)+' aus Lektionen',personal>0&&(personal===1?'1 eigene Karte':personal+' eigene Karten')].filter(Boolean).join(' · '):
          next?'Nächster Termin am '+dateTime(next.due)+' Uhr.':'Sobald du eine Karte bewertest oder ein Wort im Satz übst, siehst du hier den nächsten Termin.'}</p>
      </div>
      {first?<button className="primary" id="repeat-now" onClick={()=>open(batch(due))}>{count(Math.min(due.length,6))} üben<ArrowRight/></button>:
        !list.length&&<a className="secondary" href={'#words/context/'+focus}>Wörter im Satz üben<ArrowRight/></a>}
    </section>
    {!!list.length&&<>
      <section className="panel stack review-week">
        <h2 className="row"><CalendarDays/>Die nächsten sieben Tage</h2>
        <div className="review-days" role="group" aria-label="Wiederholungen nach Tag">
          {days.map(({date,items},i)=>{
            const key=localDay(date)
            const full=date.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})
            return <button key={key} aria-pressed={active.date===date} aria-describedby={'weekday-'+key}
              onClick={()=>select(key)}>
              <strong>{items.length}</strong>{' '}
              <span><i style={{height:Math.max(3,items.length*100/peak)+'%'}}/></span>
              <b>{i?date.toLocaleDateString('de-DE',{weekday:'short'}).replace('.',''):'Heute'}</b>
              <span hidden id={'weekday-'+key}>{full+' · '+count(items.length)}</span>
            </button>
          })}
        </div>
        <small>Heute umfasst auch überfällige Karten. Die Vorschau zeigt pro Karte nur den nächsten Termin.</small>
        <div className="row between wrap">
          <h3 aria-live="polite">{active.date.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</h3>
          <small>{count(active.items.length)}</small>
        </div>
        <Details key={focus+localDay(active.date)} items={active.items} open={open}/>
      </section>
      {weak.length>0&&<section className="panel stack">
        <h2>Gezielt nachüben</h2>
        <p>{count(weak.length)} mit kurzer Wiederholung oder mit Hilfe beim letzten Versuch. Du kannst sie schon jetzt üben.</p>
        <div className="row wrap">
          <button className="secondary" id="repeat-weak" onClick={()=>practiseWeak(weak)}><RotateCw/>{count(Math.min(unseenWeak.length||weak.length,6))} nachüben</button>
          {attempts.length>0&&weak.length!==attempts.length&&<button className="text-button" id="repeat-attempts" onClick={()=>practiseWeak(attempts)}>Nur schwierige Sätze ({attempts.length})</button>}
        </div>
      </section>}
    </>}
    <details className="panel">
      <summary>Wie entstehen meine Termine?</summary>
      <p>Bei „Nochmal“ oder einem Fehler in „Wörter im Satz“ ist der nächste Versuch nach zehn Minuten fällig. Eine frühere Wiederholung verschiebt diesen Termin nicht. Nach erfolgreichen Wiederholungen wachsen die Abstände auf bis zu 120 Tage.</p>
      <p>Lernkarten und die passenden Satzübungen teilen sich einen Termin. Bei eigenen Karten bestimmst du mit deiner Einschätzung, wann eine Wiederholung ansteht.</p>
    </details>
  </main>
}
