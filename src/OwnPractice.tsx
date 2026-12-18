import { Fragment, useEffect, useRef, useState } from 'react'
import { ArrowLeft, CircleCheck, Eye, MessageCircle, RotateCcw } from 'lucide-react'
import { GermanKeys } from './GermanKeys'
import { ownHint, ownInterval } from './ownAnswers'
import { gapParts, rateOwn, sameOwn, waiting } from './ownLogic'
import { ownLimits, type OwnCard } from './ownTypes'
import { localDay, normalize, type Rating } from './learning'
import { planKey } from './planState'
import { useStudy } from './store'
import './ownPractice.css'

type Props={cards:OwnCard[];mode:'term'|'gap';close:()=>void}
type Outcome='first'|'retry'|'shown'
type Result={outcome:Outcome;rating:Rating}
const labels={again:'Nochmal',good:'Gewusst',easy:'Leicht'}
const ratings:Rating[]=['again','good','easy']
const feedback={first:'Auf Anhieb richtig!',retry:'Jetzt stimmt es!',shown:'Lösung der Karte'}

function Example({parts,answer}:{parts:string[];answer?:string}){
  return <p className="ownp-example">{parts.map((part,i)=><Fragment key={i}>
    {part}{i<parts.length-1&&(answer?<mark>{answer}</mark>:<span role="img" aria-label="Lücke" className="ownp-gap">…</span>)}
  </Fragment>)}</p>
}

type PromptProps={
  card:OwnCard
  mode:Props['mode']
  finish:(result:Result)=>void
  selectable?:boolean
  round?:boolean
}

function Prompt({card,mode:initialMode,finish,selectable=false,round=false}:PromptProps){
  const {now,state}=useStudy()
  const [mode,choose]=useState(initialMode)
  const [drafts,change]=useState({term:'',gap:''})
  const text=drafts[mode]
  const [mistake,warn]=useState('')
  const [tried,retry]=useState(false)
  const [outcome,show]=useState<Outcome>()
  const input=useRef<HTMLInputElement>(null)
  const result=useRef<HTMLHeadingElement>(null)
  const gap=mode==='gap'
  const answer=gap?card.gap:card.term
  const parts=gapParts(card)
  const ambiguous=!gap&&state.own?.some(c=>c.id!==card.id&&normalize(c.meaning)===normalize(card.meaning))
  const shortReview=waiting(card,now.getTime())
  const retryTime=card.retryAfter&&card.retryAfter>now.getTime()?new Date(card.retryAfter).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):''
  const inRound=round&&state.plan?.day===localDay(now)
  const solved=inRound&&state.plan?.marks[planKey({kind:'own',id:card.id})]==='ok'
  useEffect(()=>{
    if(outcome)result.current?.focus()
    // Keep the daily heading in view on arrival, but return to the field
    // after a stale card is reloaded or a mixed queue replaces its prompt.
    else if(!selectable||document.activeElement===document.body)input.current?.focus()
  },[outcome,selectable])
  function edit(value:string){change(old=>({...old,[mode]:value}));warn('')}
  function check(){
    if(!text.trim())return
    const hint=ownHint(text,answer)
    if(!hint){show(tried?'retry':'first');return}
    retry(true)
    warn(hint)
    input.current?.focus()
    // A letter key should replace only the part that differs (e.g. ue → ü).
    let first=0,tail=0
    while(first<text.length&&text[first]===answer[first])first++
    while(tail<Math.min(text.length,answer.length)-first&&text.at(-tail-1)===answer.at(-tail-1))tail++
    if(first||tail)input.current?.setSelectionRange(first,text.length-tail)
  }
  if(!outcome)return <form className="stack ownp-form" onSubmit={event=>{event.preventDefault();check()}}>
    {selectable&&parts.length>0&&<div role="group" aria-label="Übungsform" className="ownp-mode">
      <button type="button" disabled={tried} aria-pressed={gap} onClick={()=>choose('gap')}>Lückentext</button>
      <button type="button" disabled={tried} aria-pressed={!gap} onClick={()=>choose('term')}>Ausdruck</button>
    </div>}
    <div id="ownp-prompt" className="stack ownp-clue">
      {gap?<><h2>Was fehlt im Satz?</h2>
        <Example parts={parts}/>
        <p><strong>Bedeutung</strong> · {card.meaning}</p>
        {parts.length>2&&<small>Dieselbe Form passt in alle Lücken. Schreib sie nur einmal.</small>}
      </>:<><small>Bedeutung</small><h2>{card.meaning}</h2>
        {ambiguous&&<p>Mehrere Karten passen. Gesucht ist „{answer.split(/\s+/u).map(w=>Array.from(w).map((c,i)=>i?'·':c).join('')).join(' ')}“.</p>}
      </>}
    </div>
    <div className="stack ownp-answer">
      <label>{gap?'Deine Ergänzung':'Dein Ausdruck'}
        <input ref={input} value={text} type="text" lang="de" spellCheck={false} autoCorrect="off"
          autoComplete="off" autoCapitalize="off" maxLength={2*ownLimits[mode]} aria-invalid={!!mistake}
          aria-describedby={'ownp-prompt ownp-rule'+(mistake?' ownp-hint':'')}
          onKeyDown={event=>{if(event.key==='Enter'&&(event.repeat||event.nativeEvent.isComposing))event.preventDefault()}}
          onChange={event=>edit(event.target.value)}/>
      </label>
      <GermanKeys editor={input} change={edit}/>
      <small id="ownp-rule">{gap?'Verwende die Form aus deinem Beispiel.':'Gib den Ausdruck so ein, wie er auf deiner Karte steht.'} Großschreibung zählt.</small>
    </div>
    {mistake&&<p id="ownp-hint" className="warning" role="alert">{mistake}</p>}
    <div className="row wrap between ownp-actions">
      <button type="submit" className="primary" disabled={!text.trim()}>{tried?'Noch einmal prüfen':'Prüfen'}</button>
      <button type="button" className="text-button" onClick={()=>show('shown')}><Eye/>Lösung zeigen</button>
    </div>
  </form>

  return <div className="stack ownp-result">
    <div className={'feedback stack '+(outcome==='shown'?'review':'good')}>
      <h2 className="row" tabIndex={-1} ref={result} aria-describedby="ownp-solution">
        {outcome==='shown'?<RotateCcw/>:<CircleCheck/>}{feedback[outcome]}
      </h2>
      <div id="ownp-solution" className="stack">
        <strong className="ownp-term">{card.term}</strong><p>{card.meaning}</p>
        {parts.length?<Example parts={parts} answer={card.gap}/>:card.example&&<p>{card.example}</p>}
      </div>
      {outcome==='shown'&&text.trim()&&<p>Deine Eingabe · <strong>{text.trim()}</strong></p>}
    </div>
    {outcome==='shown'&&!tried?
      <p className="ownp-guidance">Konntest du die Antwort vor dem Aufdecken schon im Kopf oder laut formulieren? Wenn nicht, wähle „Nochmal“.{!shortReview&&' Dann ist die Karte in zehn Minuten wieder fällig.'}</p>:
      <p className="row ownp-speak"><MessageCircle size={19}/>Wenn du magst, sag einen eigenen Satz mit diesem Ausdruck laut.</p>}
    <div role="group" aria-labelledby="ownp-rate" className="stack ownp-rate">
      <h3 id="ownp-rate">Wie gut konntest du dich erinnern?</h3>
      {inRound&&<p className="ownp-plan">{solved?'In der Tagesrunde bleibt diese Karte als „Gelöst“ markiert.':
        shortReview?'Bis zum Ende der Wartezeit bleibt die Karte bei „Noch üben“.':
        outcome==='first'?'Mit „Gewusst“ oder „Leicht“ zählt dein Treffer auf Anhieb als „Gelöst“. Mit „Nochmal“ steht in der Tagesrunde „Noch üben“.':
        'Nach einem weiteren Versuch oder dem Aufdecken steht in der Tagesrunde „Noch üben“. Für „Gelöst“ antworte beim Wiederholen auf Anhieb richtig und wähle „Gewusst“ oder „Leicht“.'}</p>}
      <div className="ownp-buttons">
        {ratings.map(rating=><button type="button" key={rating} className={rating==='good'?'primary':'secondary'}
          onClick={()=>finish({outcome,rating})}>
          <span>{labels[rating]}</span> <small>{ownInterval(card,rating,now.getTime())}</small>
        </button>)}
      </div>
      <small><span>{retryTime?'Ab '+retryTime+' Uhr kannst du die Karte wieder selbstständig lösen.':shortReview?'Deine kurze Wiederholung bleibt bis zum Termin offen.':outcome!=='first'?'Nach einer Korrektur oder Hilfe kannst du die Karte nach zehn Minuten unter „Gezielt nachüben“ erneut versuchen.':'Deine Einschätzung speichert den nächsten Termin.'}</span> Pro Karte zählt täglich eine Übung.</small>
    </div>
  </div>
}

type PlannedProps={card:OwnCard;advance:(firstTry:boolean,attempt:OwnCard)=>void;round?:boolean}

export function PlannedOwn({card,advance,round=true}:PlannedProps){
  return <PlannedStep key={card.id} card={card} advance={advance} round={round}/>
}

function PlannedStep({card,advance,round}:PlannedProps){
  const {state,set}=useStudy()
  const [frozen,freeze]=useState(card)
  const [rated,submit]=useState(false)
  const sent=useRef(false)
  const current=state.own?.find(c=>c.id===frozen.id)
  const stale=!sameOwn(current,frozen)
  function finish(result:Result){
    if(stale||sent.current)return
    sent.current=true
    const date=new Date()
    set(s=>rateOwn(s,frozen,result.rating,date,result.outcome==='first'))
    submit(true)
    advance(result.outcome==='first'&&result.rating!=='again'&&!waiting(frozen,date.getTime()),frozen)
  }
  // The rating also changes the live card, before navigation unmounts this
  // step. Only offer a fresh attempt for an external edit or review.
  if(rated||!current)return null
  return <section className="panel stack ownp">
    {stale?<div className="stack ownp-stale">
      <h2>Diese Karte hat sich geändert</h2>
      <p role="alert">Die Karte wurde bearbeitet oder bereits bewertet. Deine bisherige Antwort wird nicht gewertet.</p>
      <button type="button" className="secondary" onClick={()=>freeze(current)}>
        <RotateCcw aria-hidden="true"/>Aktuelle Karte laden
      </button>
    </div>:<Prompt card={frozen} mode={frozen.gap?'gap':'term'} finish={finish} selectable round={round}/>}
  </section>
}

function Summary({results,close}:{results:Result[];close:()=>void}){
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>heading.current?.focus(),[])
  return <div className="stack ownp-result">
    <h2 ref={heading} tabIndex={-1} aria-describedby="ownp-score">Runde beendet</h2>
    <p id="ownp-score">{results.length?
      results.filter(r=>r.outcome==='first').length+' von '+results.length+' auf Anhieb richtig.':
      'In dieser Runde wurde keine Karte bewertet.'}</p>
    {!!results.length&&<div className="stack ownp-rate">
      <h3>Deine Einschätzung</h3>
      <dl className="ownp-buttons">{ratings.map(rating=><div key={rating}>
        <dt>{labels[rating]}</dt><dd>{results.filter(r=>r.rating===rating).length}</dd>
      </div>)}</dl>
    </div>}
    <button className="primary" type="button" onClick={close}><ArrowLeft/>Zurück zu meinen Karten</button>
  </div>
}

export function OwnPractice({cards,mode,close}:Props){
  const {state,set}=useStudy()
  // A null slot records a changed or deleted card. Never replace the frozen
  // prompt with an edited copy while the learner is answering it.
  const [steps,advance]=useState<(Result|null)[]>([])
  const index=steps.length
  const card=cards[index]
  const changed=!!card&&!sameOwn(state.own?.find(item=>item.id===card.id),card)
  const results=steps.filter((step):step is Result=>step!==null)
  const skipped=index-results.length
  useEffect(()=>{
    if(changed)advance(old=>old.length===index?[...old,null]:old)
  },[changed,index])
  function finish(result:Result){
    if(!card||changed)return
    const date=new Date()
    set(s=>rateOwn(s,card,result.rating,date,result.outcome==='first'))
    advance(old=>old.length===index?[...old,result]:old)
  }
  return <>
    <div className="row wrap between ownp-heading">
      <h1>Eigene Karten üben</h1>
      {card&&<button className="text-button" type="button" onClick={close}><ArrowLeft/>Runde verlassen</button>}
    </div>
    <section className="panel stack ownp">
      {card&&<div className="stack ownp-status">
        <div className="row between wrap"><strong role="status">Karte {index+1} von {cards.length}</strong>
          <small>{mode==='gap'?'Lückentext':'Bedeutung → Ausdruck'}</small>
        </div>
        <progress value={index} max={cards.length} aria-label="Fortschritt in dieser Runde"/>
      </div>}
      {!!skipped&&<p className="soft" role="status">{skipped===1?'Eine Karte wurde geändert oder gelöscht und übersprungen.':
        skipped+' Karten wurden geändert oder gelöscht und übersprungen.'}</p>}
      {!card?<Summary results={results} close={close}/>:!changed&&<Prompt key={card.id} card={card} mode={mode} finish={finish}/>}
    </section>
  </>
}
