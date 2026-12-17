import { useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, CornerUpLeft, Eye, Lightbulb, RotateCcw } from 'lucide-react'
import { findLesson, trackKeys, tracks } from './content'
import { puzzles, type Puzzle } from './content/syntax'
import { useStudy } from './store'
import { GermanKeys } from './GermanKeys'
import { localDay } from './learning'
import { makeRound, matches, saveSyntax, sentence, shuffled } from './syntaxLogic'
import type { Track } from './types'
import './syntax.css'

type InputMode='tiles'|'write'
function Builder({item,onNext,last,mode,choose,planned}:{
  item:Puzzle;onNext:(independent:boolean)=>void;last:boolean;mode:InputMode;choose:(mode:InputMode)=>void;planned?:boolean
}){
  const {state,set}=useStudy()
  const [pool]=useState(()=>shuffled(item))
  const [built,put]=useState<number[]>([])
  const [typed,write]=useState('')
  const [previousDay]=useState(state.syntax?.[item.id]?.day)
  const [hint,help]=useState(false)
  const [tried,retry]=useState(false)
  const [wrong,warn]=useState(false)
  const [outcome,finish]=useState<{independent:boolean;revealed:boolean;counted:boolean}|null>(null)
  const next=useRef<HTMLButtonElement>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  const isTyped=mode==='write'
  const ready=isTyped?!!typed.trim():built.length===item.parts.length
  const solution=sentence(item,item.parts.map((_,i)=>i))
  const written=typed.trim()
  const typedAsFull=matches(item,written)
  const answer=isTyped?(typedAsFull?written:item.start+' '+written):sentence(item,built)
  const acceptedSentence=answer.replace(/[.!?]$/u,'')+'.'
  const lesson=findLesson(item.id)!
  function check(reveal=false){
    if(outcome||(reveal?!tried:!ready))return
    const date=new Date()
    if(!reveal&&!matches(item,answer)){
      if(!tried)set(s=>saveSyntax(s,item.id,false,date))
      retry(true)
      warn(true)
      return
    }
    const independent=!tried&&!hint&&!reveal
    finish({independent,revealed:reveal,counted:previousDay!==localDay(date)})
    if(!tried)set(s=>saveSyntax(s,item.id,independent,date))
    requestAnimationFrame(()=>next.current?.focus({preventScroll:true}))
  }
  function change(values:number[]){put(values);warn(false)}
  return <section className="panel stack syntax-builder">
    <div>
      <small>{tracks[lesson.track].title} · {item.topic}</small>
      <h2 className="target-sentence" lang="en">{item.en}</h2>
    </div>
    {!outcome&&<>
      <div className="row wrap syntax-mode" role="group" aria-label="Eingabe">
        <button aria-pressed={!isTyped} onClick={()=>{choose('tiles');warn(false)}}>Bausteine</button>
        <button aria-pressed={isTyped} onClick={()=>{choose('write');warn(false)}}>Selbst schreiben</button>
      </div>
      <p className="muted">{isTyped?'Schreibe den Satz zu Ende. Mehrere Formulierungen sind möglich.':'Tippe die Satzteile in der richtigen Reihenfolge an. Erneutes Tippen legt einen Teil zurück.'}</p>
      {isTyped?<><label className="syntax-write">{item.start}
        <textarea ref={editor} value={typed} onChange={e=>{write(e.target.value);warn(false)}} maxLength={500}
          autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="Satz ergänzen" rows={3}/>
      </label>
        <GermanKeys editor={editor} change={s=>{write(s);warn(false)}}/>
      </>:<>
        <div className="sentence-work" aria-label="Dein Satz" role="group">
          <strong>{item.start}</strong>
          {built.map((index,pos)=><button key={index} aria-label={'Zurücklegen – '+item.parts[index]}
            onClick={()=>change(built.filter((_,i)=>pos!==i))}>{item.parts[index]}</button>)}
          <span aria-hidden="true">{ready?'.':'…'}</span>
        </div>
        <div className="syntax-pool row wrap" role="group" aria-label="Satzteile">
          {pool.map(index=><button key={index} disabled={built.includes(index)}
            onClick={()=>change([...built,index])}>{item.parts[index]}</button>)}
        </div>
        <div className="row between wrap">
          <small aria-live="polite">{built.length} von {pool.length} eingesetzt</small>
          <button className="text-button" disabled={!built.length} onClick={()=>change(built.slice(0,-1))}>
            <CornerUpLeft/>Zurück
          </button>
        </div>
      </>}
      {wrong&&<div className="feedback review" role="status">
        <strong>{isTyped?'Dein Satz weicht vom Beispiel ab. Andere Formulierungen sind möglich.':'Die Reihenfolge passt noch nicht zum Zielsatz.'}</strong>
        <p>{item.hint}</p>
      </div>}
      {hint&&!wrong&&<p className="soft">{item.hint}</p>}
      <div className="row wrap syntax-actions">
        <button className="primary" disabled={!ready} onClick={()=>check()}>Prüfen <Check/></button>
        {!hint&&!wrong&&<button className="text-button" onClick={()=>help(true)}><Lightbulb/>Hinweis</button>}
        {tried&&<button className="text-button" onClick={()=>check(true)}><Eye/>Auflösen</button>}
      </div>
    </>}
    {outcome&&<>
      <div className={'feedback '+(outcome.revealed?'review':'good')} role="status">
        <h3>{outcome.revealed?'Musterlösung':outcome.independent?'Auf Anhieb richtig!':'Richtig!'}</h3>
        <p className="target-sentence">{outcome.revealed?solution:acceptedSentence}</p>
        {!outcome.revealed&&acceptedSentence!==solution&&<p>Musterlösung · {solution}</p>}
        {outcome.revealed&&isTyped&&written&&<p>Deine Eingabe · {written}</p>}
        <p>{item.why}</p>
      </div>
      <small>{outcome.counted?'Für dein Tagesziel gezählt.':'Heute schon gezählt.'} {outcome.independent?'Die nächste Wiederholung ist eingeplant.':'In zehn Minuten wird der Satz wieder fällig.'}</small>
      <div className="row between wrap">
        <button className="primary" ref={next} onClick={()=>onNext(outcome.independent)}>{planned?'Weiter':last?'Zur Auswertung':'Nächster Satz'}<ArrowRight/></button>
        <a className="text-button" href={'#lesson/'+item.id+'/grammar'}>Zur Lektion</a>
      </div>
    </>}
  </section>
}

export function PlannedSyntax({id,advance}:{id:string;advance:()=>void}){
  const [mode,choose]=useState<InputMode>('tiles')
  const item=puzzles.find(p=>p.id===id)!
  return <div className="syntax-page"><Builder item={item} onNext={advance} last planned mode={mode} choose={choose}/></div>
}

export default function Syntax({filter}:{filter?:string}){
  const {state,now}=useStudy()
  const direct=findLesson(filter??'')
  const track:Track|'mix'=direct?.track??(trackKeys.includes(filter as Track)?filter as Track:filter==='mix'?'mix':state.focus)
  const [queue,start]=useState(()=>makeRound(puzzles,state,track,Date.now(),direct?.id))
  const [answers,append]=useState<boolean[]>([])
  const [mode,choose]=useState<InputMode>('tiles')
  const title=useRef<HTMLHeadingElement>(null)
  const current=queue[answers.length]
  function move(updated:boolean[]){
    append(updated)
    title.current?.focus()
    window.scrollTo(0,0)
  }
  const inTrack=puzzles.filter(p=>track==='mix'||findLesson(p.id)?.track===track)
  const practiced=inTrack.filter(p=>state.syntax?.[p.id]).length
  const due=inTrack.filter(p=>(state.syntax?.[p.id]?.due??Infinity)<=now.getTime()).length
  return <main className="narrow stack syntax-page">
    <a className="text-button" href={direct?'#lesson/'+direct.id+'/grammar':'#practice/grammar'}><ChevronLeft/>{direct?direct.title:'Grammatik'}</a>
    <div className="row between wrap">
      <h1 ref={title} tabIndex={-1}>Satzbau</h1>
      <label className="syntax-filter">Lernpfad
        <select value={track} onChange={e=>{location.hash='syntax/'+e.target.value}}>
          <option value="mix">Alle</option>
          {trackKeys.map(t=><option key={t} value={t}>{tracks[t].title}</option>)}
        </select>
      </label>
    </div>
    <p className="muted">{practiced} von {inTrack.length} Sätzen geübt · {due} fällig. Pro Satz zählt ein Versuch am Tag.</p>
    {current?<>
      <div className="row">
        <strong>Satz {answers.length+1} von {queue.length}</strong>
        <div className="bar grow"><span style={{width:answers.length/queue.length*100+'%'}}/></div>
      </div>
      <Builder key={current.id} item={current} last={answers.length===queue.length-1} mode={mode} choose={choose}
        onNext={independent=>move([...answers,independent])}/>
    </>:<section className="panel stack">
      <h2>{answers.filter(Boolean).length} von {answers.length} auf Anhieb richtig</h2>
      <p>Lies die Sätze noch einmal laut und bilde dann eigene Beispiele.</p>
      {queue.map((item,i)=><details key={item.id}>
        <summary>{item.topic} · {answers[i]?'richtig':'wiederholen'}</summary>
        <p>{sentence(item,item.parts.map((_,n)=>n))}</p><p>{item.why}</p>
      </details>)}
      <div className="row wrap">
        <button className="primary" onClick={()=>{start(makeRound(puzzles,state,track,Date.now(),undefined,queue.map(p=>p.id)));move([])}}><RotateCcw/>Neue Runde</button>
        <a className="secondary" href="#home">Zu Heute</a>
      </div>
    </section>}
  </main>
}
