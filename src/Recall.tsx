import { Fragment, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, Lightbulb, RotateCcw } from 'lucide-react'
import { tracks, type Card } from './content'
import { useStudy } from './store'
import { shortReview } from './flashcards'
import { SaveWord } from './ui'
import { Speaker } from './Media'
import { GermanKeys } from './GermanKeys'
import { ChangeDetails } from './ChangeView'
import { compare, completeRecall, question, recallBatch } from './recallLogic'
import './change.css'
import './recall.css'

type Outcome='independent'|'help'|'revealed'|'rehearsal'
type Result={card:Card;outcome:Outcome}

function Term({card}:{card:Card}){
  return <div className="row wrap">
    <strong>{card.de}</strong>
    <Speaker text={card.de} file={card.lesson.id+'-word-'+card.index}/>
  </div>
}

export function RecallPrompt({card,last,onNext}:{card:Card;last:boolean;onNext:(r:Result)=>void}){
  const {set,state}=useStudy()
  const {answers,clue,parts,note,sentence}=question(card)
  const [values,write]=useState(answers.map(()=>''))
  const [errors,warn]=useState<string[]>([])
  const [hint,help]=useState(false)
  const [tried,retry]=useState(false)
  const [result,finish]=useState<Outcome|null>(null)
  const fields=useRef<(HTMLInputElement|null)[]>([])
  const editor=useRef<HTMLInputElement|null>(null)
  const feedback=useRef<HTMLHeadingElement>(null)
  const title=useRef<HTMLHeadingElement>(null)
  const answered=values.every(v=>v.trim())
  const response=parts.map((p,i)=>i%2===1?values[(i-1)/2].trim():p).join('')
  const due=state.reviews[card.id]?.due
  useEffect(()=>{
    title.current?.focus({preventScroll:true})
    window.scrollTo(0,0)
  },[])
  useEffect(()=>{if(result)feedback.current?.focus()},[result])
  function edit(i:number,value:string){
    if(i<0||result)return
    write(old=>old.map((v,j)=>j===i?value:v))
    warn(old=>old.map((v,j)=>j===i?'':v))
  }
  function grade(reveal=false){
    if(result)return
    if(!reveal){
      const issues=answers.map((answer,i)=>compare(values[i],answer))
      const bad=issues.findIndex(Boolean)
      if(bad!==-1){
        if(!tried)set(s=>completeRecall(s,card.id,false))
        retry(true)
        warn(issues)
        fields.current[bad]?.focus()
        return
      }
    }
    const at=new Date()
    const outcome=reveal?'revealed':hint||tried?'help':shortReview(state,card.id,at.getTime())?'rehearsal':'independent'
    finish(outcome)
    if(!tried)set(s=>completeRecall(s,card.id,outcome==='independent',at,!reveal))
  }
  return <section className="panel stack recall-panel">
    <div className="row between">
      <div>
        <small>{tracks[card.lesson.track].title} · {card.lesson.title}</small>
        <h2 tabIndex={-1} ref={title} lang="en">{card.en}</h2>
      </div>
      <SaveWord card={card}/>
    </div>
    {!result?<><div className="row between wrap">
      <span className="muted">Setze den Ausdruck in der passenden Form ein.</span>
      {!hint&&<button className="text-button" onClick={()=>help(true)}><Lightbulb/>Grundform zeigen</button>}
    </div>
    {hint&&<div className="recall-tip"><Term card={card}/></div>}
    <form className="stack" onSubmit={e=>{e.preventDefault();grade()}}>
      <span hidden id="recall-clue">{clue}</span>
      <div className="recall-sentence">
        {parts.map((p,j)=>{
          if(j%2===0)return <Fragment key={j}>{p}</Fragment>
          const i=(j-1)/2
          return <input key={j} value={values[i]} spellCheck={false} autoCorrect="off" autoCapitalize="off" autoComplete="off"
            ref={node=>{fields.current[i]=node;if(node&&i===0&&!editor.current)editor.current=node}}
            onFocus={e=>{editor.current=e.target}} onChange={e=>edit(i,e.target.value)}
            onKeyDown={e=>{
              if(e.key==='Enter'&&!e.nativeEvent.isComposing&&!answered){
                e.preventDefault()
                fields.current[values.findIndex(v=>!v.trim())]?.focus()
              }
            }}
            aria-label={'Lücke '+(i+1)+' von '+answers.length} aria-invalid={!!errors[i]}
            aria-describedby={'recall-clue'+(errors[i]?' error-'+i:'')} maxLength={100}
            style={{width:Math.min(28,Math.max(7,p.length+3))+'ch'}}/>
        })}
      </div>
      <div className="row wrap between">
        <GermanKeys editor={editor} change={v=>edit(fields.current.indexOf(editor.current),v)}/>
        {answers.length>1&&<small>Ein Feld pro Satzteil</small>}
      </div>
      {errors.some(Boolean)&&<div className="warning" role="alert">
        {errors.map((error,i)=>error&&<p key={i} id={'error-'+i}>{answers.length>1&&<strong>Lücke {i+1} · </strong>}{error}</p>)}
      </div>}
      <div className="row wrap between">
        <button className="primary" type="submit" disabled={!answered}>{tried?'Noch einmal prüfen':'Prüfen'}</button>
        {(hint||tried)&&<button type="button" className="text-button" onClick={()=>grade(true)}>Lösung zeigen</button>}
      </div>
    </form></>:<>
      <div className={'feedback '+(result==='revealed'?'review':'good')}>
        <h3 className="row" tabIndex={-1} ref={feedback} aria-describedby="recall-solution recall-note">
          {result==='revealed'?<RotateCcw/>:<CircleCheck/>}
          {result==='independent'?'Auf Anhieb richtig!':result==='rehearsal'?'Gut wiederholt!':result==='help'?'Jetzt stimmt es!':'Lösung der Karte'}
        </h3>
        <p id="recall-solution" className="recall-solution">{parts.map((p,i)=>i%2===1?<strong key={i}>{p}</strong>:p)}</p>
        {result==='rehearsal'&&<p>Für einen selbstständigen Abruf übe nach dem angezeigten Termin noch einmal.</p>}
        {result==='revealed'&&!tried&&<p>Ohne eigenen Versuch zählt diese Karte nicht zum Tagesziel.</p>}
      </div>
      <div><Term card={card}/><p id="recall-note">{note}</p></div>
      {result==='revealed'&&values.some(v=>v.trim())&&response!==sentence&&
        <ChangeDetails title="Deine Antwort vergleichen" before={response} after={sentence}/>}
      <details><summary>Ein weiteres Beispiel</summary><p>{card.example}</p></details>
      <div className="row wrap between">
        {due&&<small>Wiederholung am {new Date(due).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})} Uhr</small>}
        <button className="primary" onClick={()=>onNext({card,outcome:result})}>{last?'Auswertung':'Weiter'}<ArrowRight/></button>
      </div>
    </>}
  </section>
}

export default function Recall({cards,onExit,lesson}:{cards:Card[];onExit?:()=>void;lesson?:string}){
  const {state}=useStudy()
  const [round,start]=useState(()=>recallBatch(cards,state,Date.now()))
  const [seen,mark]=useState(round)
  const [results,add]=useState<Result[]>([])
  const [generation,advance]=useState(0)
  const summary=useRef<HTMLHeadingElement>(null)
  const card=round[results.length]
  const trouble=results.filter(r=>r.outcome!=='independent').map(r=>r.card)
  const nextBatch=card?[]:recallBatch(cards,state,Date.now(),seen)
  useEffect(()=>{if(!card){summary.current?.focus({preventScroll:true});window.scrollTo(0,0)}},[card])
  function repeat(selection:Card[]){
    start(selection)
    mark(old=>[...new Set([...old,...selection])])
    add([])
    advance(g=>g+1)
  }
  const exit=onExit?<button className="text-button" onClick={onExit}><ArrowLeft/>Zum Wortschatz</button>:
    lesson?<a className="text-button" href={'#lesson/'+lesson+'/words'}><ArrowLeft/>Zur Lektion</a>:
    <a className="text-button" href="#words"><ArrowLeft/>Zum Wortschatz</a>
  return <main className="narrow stack recall">
    <div className="row wrap between">
      <h1>Wörter im Satz</h1>{exit}
    </div>
    {card?<><div>
      <div className="row wrap between">
        <strong aria-live="polite">Satz {results.length+1} von {round.length}</strong>
        <small>{round.length===1?'Einzelübung':'Übungsrunde'} · Großschreibung zählt</small>
      </div>
      <progress className="vocab-progress" value={results.length} max={round.length} aria-label="Abgeschlossene Sätze"/>
    </div>
    <RecallPrompt key={generation+'-'+card.id} card={card} last={results.length+1===round.length} onNext={r=>add([...results,r])}/>
    <small>Der erste Versuch pro Ausdruck zählt zum Tagesziel. Nach einem Fehler oder mit Hilfe übst du die Karte in etwa zehn Minuten erneut.</small>
    </>:!round.length?<div className="panel"><p>Für diese Auswahl gibt es gerade keine Sätze.</p></div>:
      <section className="panel stack">
        <h2 ref={summary} tabIndex={-1}>{results.length-trouble.length} von {results.length} auf Anhieb richtig</h2>
        <p>{trouble.length?'Übe die schwierigen Formen noch einmal. Die nächste Wiederholung bleibt eingeplant.':'Die nächsten Wiederholungen sind eingeplant.'}</p>
        <ul className="recall-summary">{results.map(({card,outcome})=><li key={card.id} className="row">
          {outcome==='independent'?<Check/>:<RotateCcw/>}
          <div className="grow"><strong>{card.de}</strong><p><small>{outcome==='independent'?'Sicher':outcome==='rehearsal'?'Vor dem Termin wiederholt':outcome==='help'?'Mit Hilfe oder Korrektur':'Lösung angesehen'}</small></p></div>
          <SaveWord card={card}/>
        </li>)}</ul>
        <div className="row wrap">
          {!!trouble.length&&<button className="secondary" onClick={()=>repeat(trouble)}>Schwierige Formen wiederholen</button>}
          {!!nextBatch.length&&<button className="primary" onClick={()=>repeat(nextBatch)}>Nächste Runde<ArrowRight/></button>}
          {!trouble.length&&!nextBatch.length&&<button className="secondary" onClick={()=>repeat(round)}>Noch einmal üben</button>}
        </div>
      </section>}
  </main>
}
