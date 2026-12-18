import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { checkItems, results } from './check'
import { confirmChoice, examples, markExample, readAlong, type Diagnostic } from './checkProgress'
import { transferItems } from './content/checkPractice'
import { accepted, localDay } from './learning'
import { findLesson, skills } from './content'
import { useStudy } from './store'
import { GermanKeys } from './GermanKeys'
import { Player } from './Media'
import './checkup.css'

const drill=(item:typeof checkItems[number])=>'#drill/'+item.target.join('/')+'/check'

function toStart(){
  requestAnimationFrame(()=>{
    window.scrollTo(0,0)
    document.querySelector<HTMLElement>('main h1')?.focus()
  })
}

export function Checkup({start}:{start?:string}){
  const {state}=useStudy()
  if(!state.check||state.checkDraft){
    const draft=state.checkDraft??[]
    return <Question key={draft.join('-')} answers={draft}/>
  }
  if(start&&/^[1-9]$/.test(start))return <Example check={state.check} number={Number(start)}/>
  return <Summary check={state.check}/>
}

function Question({answers}:{answers:number[]}){
  const {state,set}=useStudy()
  const [selected,select]=useState(-1)
  const item=checkItems[answers.length]
  const read=state.checkDraftText?.includes(answers.length+1)
  useEffect(()=>{
    if(location.hash!=='#check')location.replace('#check')
  },[])
  function next(){
    set(s=>confirmChoice(s,answers,selected))
    toStart()
  }
  return <main className="narrow stack">
    <h1 tabIndex={-1}>B2-Kurzcheck</h1>
    {!answers.length&&<p className="muted">Neun kurze Aufgaben zeigen dir, wo du wieder einsteigen kannst. Für eine offizielle Einstufung reicht dieser Selbstcheck nicht aus.</p>}
    <section className="panel stack">
      <div className="row between"><strong>{item.area}</strong><span>Aufgabe {answers.length+1} von {checkItems.length}</span></div>
      <div className="bar"><span style={{width:answers.length/checkItems.length*100+'%'}}/></div>
      <h2>{item.question}</h2>
      {item.audio&&<>
        <Player file={item.audio+'-listening'}/>
        {read?<div className="soft"><strong>Mit Transkript</strong><p>{findLesson(item.audio)?.listening}</p></div>:
          selected<0&&<button className="text-button" onClick={()=>set(s=>readAlong(s,answers.length+1))}>Mit Transkript lösen</button>}
      </>}
      {item.options.map((choice,i)=><button key={i} className={'choice '+(selected<0?'':i===item.answer?'correct':selected===i?'wrong':'')}
        disabled={selected>=0} onClick={()=>select(i)}><span>{String.fromCharCode(65+i)}</span>{choice}{i===item.answer&&selected>=0&&<Check/>}</button>)}
      {selected>=0&&<>
        <div role="status" className={'feedback '+(selected===item.answer?'good':'review')}>
          <strong>{selected===item.answer?'Richtig!':'Richtig ist „'+item.options[item.answer]+'“'}</strong>
          <p>{item.why}</p>
          {item.audio&&!read&&<details><summary>Transkript</summary>{findLesson(item.audio)?.listening}</details>}
        </div>
        <button className="primary" onClick={next}>{answers.length===checkItems.length-1?'Auswertung':'Weiter'}<ArrowRight/></button>
      </>}
    </section>
    {state.check?<button className="text-button" onClick={()=>{
      set(s=>({...s,checkDraft:undefined,checkDraftText:undefined}))
      if(location.hash!=='#check')location.hash='#check'
      else toStart()
    }}><ChevronLeft/>Wiederholung abbrechen und Ergebnis behalten</button>:
    <small>Mit „Weiter“ wird deine Antwort gespeichert. Du kannst später hier weitermachen.</small>}
  </main>
}

function Summary({check}:{check:Diagnostic}){
  const {state,now,set}=useStudy()
  const {areas,score}=results(check.answers)
  const rows=examples(check,localDay(now))
  const lesson=rows.find(row=>{
    const target=row.item.target.join('/')
    return row.missed&&(!state.done[target]||state.missed[target])
  })
  const next=rows.find(row=>row.open)
  const independent=rows.filter(row=>row.entry?.mark==='independent').length
  const supported=rows.filter(row=>row.entry?.mark==='supported').length
  return <main className="narrow stack">
    <h1 tabIndex={-1}>B2-Kurzcheck</h1>
    <section className="panel stack">
      <h2>{score} von {checkItems.length} richtig</h2>
      {areas.map(({area,ok,total})=><div key={area} className="row"><strong>{area}</strong><div className="bar grow"><span style={{width:ok/total*100+'%'}}/></div>{ok} / {total}</div>)}
      {!!check.withText?.length&&<p className="muted">Mit Transkript bearbeitet · {check.withText.length} von 3 Höraufgaben</p>}
      {lesson?<div className="soft check-focus">
        <small>Deine Empfehlung · {lesson.item.area}</small>
        <h3>{lesson.item.title}</h3>
        <p>{lesson.number===5?'Bitte das Team um einen Vergleich und erkläre, was ihr damit herausfinden wollt.':lesson.item.cue}</p>
        <a className="text-button" href={drill(lesson.item)}>Jetzt üben<ArrowRight/></a>
      </div>:<a className="text-button" href="#practice/speaking">Frei sprechen üben<ArrowRight/></a>}
    </section>
    <section className="panel stack">
      <h2>Neue Beispiele</h2>
      <p>{next?'Schreib die fehlenden Wörter selbst. Die Themen aus dem Kurzcheck, die dir noch schwerfallen, kommen zuerst.':supported?'Alle Beispiele gelöst. Versuch es morgen noch einmal auf Anhieb.':'Alle neun Beispiele auf Anhieb gelöst. Wende das Gelernte in einer passenden Lektion an.'}</p>
      <div>
        <div className="row between wrap"><strong>{independent} auf Anhieb</strong><span>{supported} nach Korrektur oder mit Hilfe</span></div>
        <div className="bar example-meter"><span style={{width:independent/rows.length*100+'%'}}/><span style={{width:supported/rows.length*100+'%'}}/></div>
      </div>
      {next&&<a className="primary" href={'#check/'+next.number}>{independent+supported?'Weiterüben':'Neue Beispiele üben'}<ArrowRight/></a>}
      <ol className="example-list">
        {rows.map(({number,item,entry,missed})=><li key={number}>
          <a className="row" href={'#check/'+number}>
            <span className="grow">
              <small>{item.area}{missed?' · Im Kurzcheck falsch beantwortet':''}</small>
              <strong>{item.title}</strong>
              {entry&&<small>{entry.mark==='help'?'Angefangen':entry.mark==='supported'?'Nach Korrektur oder mit Hilfe gelöst':'Auf Anhieb gelöst'}</small>}
            </span>
            <ChevronRight size={18} aria-hidden="true"/>
          </a>
        </li>)}
      </ol>
    </section>
    <button className="text-button" onClick={()=>{set(s=>({...s,checkDraft:[]}));toStart()}}><RotateCcw/>Check wiederholen</button>
  </main>
}

function Example({check,number}:{check:Diagnostic;number:number}){
  const {set,now}=useStudy()
  const item=checkItems[number-1]
  const q=transferItems[number-1]
  const editor=useRef<HTMLInputElement>(null)
  const [input,write]=useState('')
  const [text,showText]=useState(false)
  const [hint,showHint]=useState(false)
  const [answer,reveal]=useState(false)
  const [wrong,error]=useState(false)
  const [solved,finish]=useState('')
  const [helped,assist]=useState(false)
  const day=localDay(now)
  const entry=check.practice?.[number]
  const assisted=helped||(entry?.day===day&&entry.mark==='help')
  const rows=examples(check,day)
  const next=rows.find(row=>row.open&&row.number!==number)
  const [id,skill]=item.target
  function help(){
    assist(true)
    set(s=>markExample(s,number,'help'))
  }
  function change(value:string){
    error(false)
    write(value)
  }
  function verify(){
    const match=q.answers.find(v=>accepted(input,[v]))
    if(!match){
      error(true)
      help()
      editor.current?.select()
      return
    }
    set(s=>markExample(s,number,assisted?'assisted':'solved'))
    finish(match)
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('#example-result')?.focus())
  }
  return <main className="narrow stack">
    <a className="text-button" href="#check"><ChevronLeft/>Zur Auswertung</a>
    <div><small>Neues Beispiel · {item.area}</small><h1>{item.title}</h1></div>
    <section className="panel stack">
      <p>{q.prompt}</p>
      {q.audio&&<>
        <Player file={q.audio+'-listening'}/>
        {text||solved?<div className="soft"><strong>Transkript</strong><p>{findLesson(q.audio)?.listening}</p></div>:
          <button className="text-button" onClick={()=>{help();showText(true)}}>Transkript als Hilfe öffnen</button>}
      </>}
      {!solved?<form className="stack" onSubmit={event=>{event.preventDefault();verify()}}>
        <p id="example-sentence" className="soft example-phrase">{q.before} <span aria-label="Lücke" role="img">___</span> {q.after}</p>
        <div className="example-editor">
          <label htmlFor="example-input">Fehlende Wörter</label>
          <input ref={editor} id="example-input" aria-describedby="example-sentence" value={input} onChange={e=>change(e.target.value)}
            maxLength={100} spellCheck={false} autoComplete="off" autoCapitalize="off"/>
          <GermanKeys editor={editor} change={change}/>
        </div>
        {wrong&&<div role="alert" className="feedback review">Noch nicht ganz. Prüfe die Form und die Schreibweise oder nutze den Tipp.</div>}
        <button className="primary" disabled={!input.trim()}>Antwort prüfen</button>
        <div className="row wrap between">
          {!hint&&<button type="button" className="text-button" onClick={()=>{help();showHint(true)}}>Tipp zeigen</button>}
          {!answer&&<button type="button" className="text-button" onClick={()=>{help();reveal(true)}}>Lösung zeigen</button>}
        </div>
        {hint&&<p role="status" className="soft">{q.hint}</p>}
        {answer&&<p role="status" className="soft"><strong>{q.answers.join(' / ')}</strong> · Schreib die Lösung selbst in das Feld.</p>}
        <small>{entry?.day===day&&entry.mark!=='help'?'Für heute zählt bereits dein erstes Ergebnis.':assisted?'Heute zählt dieses Beispiel zur Übung nach Korrektur oder mit Hilfe.':'Auf Anhieb heißt, dass du die Lücke beim ersten Versuch ohne Hilfe löst.'}</small>
      </form>:<>
        <div id="example-result" role="status" tabIndex={-1} className="feedback good">
          <strong>{assisted?'Nach Korrektur oder mit Hilfe gelöst':'Richtig!'}</strong>
          <p>{q.before} <strong>{solved}</strong> {q.after}</p>
          <p>{q.why}</p>
        </div>
        <a className="primary" href={next?'#check/'+next.number:'#check'}>{next?'Nächstes Beispiel':'Zurück zum Ergebnis'}<ArrowRight/></a>
      </>}
    </section>
    <section className="panel stack">
      <h2>In der Lektion anwenden</h2>
      {solved&&<p>{item.cue}</p>}
      <a className="text-button" href={drill(item)}>{skills[skill]} · {findLesson(id)?.title}<ChevronRight/></a>
    </section>
  </main>
}
