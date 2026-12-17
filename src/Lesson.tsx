import { useEffect, useRef, useState } from 'react'
import { GermanKeys } from './GermanKeys'
import { ArrowRight, Check, ChevronLeft, CircleCheck, Info, Lightbulb, MessagesSquare, RotateCcw } from 'lucide-react'
import { deck, skills, steps, tracks } from './content'
import type { Lesson, Prompt, Quiz, Skill } from './types'
import { accepted, assess, keyFor, nextStep, recommended } from './learning'
import { useStudy } from './store'
import { Player, Recorder, Speaker } from './Media'
import { localTutor, SaveWord, SkillIcon } from './ui'
import { WordRound } from './Vocabulary'

type Answer = (success:boolean)=>void
function Feedback({ok,why,solution}:{ok:boolean;why:string;solution?:string}){
  return <div role="status" className={'feedback '+(ok?'good':'review')}>
    <h3 className="row">{ok?<CircleCheck/>:<RotateCcw/>}{ok?'Richtig!':'Zum Wiederholen vorgemerkt'}</h3>
    {!ok&&solution&&<p><strong>{solution}</strong></p>}
    <p>{why}</p>
  </div>
}
function Choice({quiz,answer}:{quiz:Quiz;answer:Answer}){
  const [picked,choose]=useState(-1)
  const [order]=useState(()=>{
    const list=quiz.choices.map((_,i)=>i)
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    return list
  })
  return <div className="stack">
    <h3>{quiz.question}</h3>
    <div className="choices stack">
      {order.map((i,n)=><button key={i} className={'choice '+(picked===-1?'':i===quiz.correct?'correct':picked===i?'wrong':'')}
        disabled={picked!==-1} onClick={()=>{choose(i);answer(i===quiz.correct)}}>
        <span>{String.fromCharCode(65+n)}</span>{quiz.choices[i]}{picked!==-1&&i===quiz.correct&&<Check/>}
      </button>)}
    </div>
    {picked!==-1&&<Feedback ok={picked===quiz.correct} solution={'Richtig ist „'+quiz.choices[quiz.correct]+'“'} why={quiz.why}/>}
  </div>
}
function Grammar({item,answer}:{item:Lesson['grammar'];answer:Answer}){
  const editor=useRef<HTMLInputElement>(null)
  const [text,change]=useState('')
  const [graded,grade]=useState(false)
  const [before,after]=item.sentence.split('___')
  const ok=accepted(text,item.answers)
  return <form className="stack" onSubmit={e=>{e.preventDefault();if(!graded&&text.trim()){grade(true);answer(ok)}}}>
    <h3>Ergänze die Lücke.</h3>
    <div className="sentence soft">{before}<input ref={editor} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="Lücke" value={text} onChange={e=>change(e.target.value)} disabled={graded}/>{after}</div>
    {!graded&&<GermanKeys editor={editor} change={change}/>}
    <details><summary>Hinweis</summary><p>{item.hint}</p></details>
    {graded?<Feedback ok={ok} why={item.why} solution={item.answers.join(' / ')}/>:<button className="primary" disabled={!text.trim()}>Prüfen</button>}
  </form>
}

function Production({lesson:l,speaking,answer}:{lesson:Lesson;speaking:boolean;answer:Answer}){
  const {state,set}=useStudy()
  const item:Prompt=speaking?l.speaking:l.writing
  const editor=useRef<HTMLTextAreaElement>(null)
  const write=(value:string)=>set(s=>({...s,drafts:{...s.drafts,[l.id]:value}}))
  const draft=state.drafts[l.id]||''
  const [review,toggle]=useState(false)
  const [sent,submit]=useState(false)
  const [checks,tick]=useState<boolean[]>(item.check.map(()=>false))
  const count=draft.trim().split(/\s+/).filter(Boolean).length
  const good=checks.every(Boolean)
  const connector=/\b(weil|obwohl|falls|da|dass|wenn|während|damit|daher|deshalb|jedoch|dennoch|aber|trotzdem|deswegen|außerdem|sodass|indem|sobald)\b/i.test(draft)
  return <div className="stack">
    <p className="task">{item.task}</p>
    {speaking?<Recorder/>:<>
      <textarea ref={editor} rows={7} placeholder="Schreib deine Antwort hier …" aria-label="Dein Text" maxLength={8000} value={draft} disabled={sent}
        onChange={e=>write(e.target.value)}/>
      {!sent&&<GermanKeys editor={editor} change={write}/>}
      <small>{count} {count===1?'Wort':'Wörter'} · Entwurf in diesem Browser</small>
    </>}
    {!review?<button className="primary" disabled={!speaking&&!draft.trim()} onClick={()=>toggle(true)}>{speaking?'Ich habe laut geantwortet':'Mit Beispiel vergleichen'}</button>:
      <div className="stack">
        <div className="soft stack">
          <h3>Beispielantwort</h3>
          {speaking&&<Player file={l.id+'-speaking'}/>}
          <p className="prewrap">{item.model}</p>
          {!speaking&&!connector&&<p><Lightbulb size={17}/> Probiere einen Nebensatz mit „obwohl“, „damit“ oder „weil“.</p>}
        </div>
        <h3>Was hast du geschafft?</h3>
        {item.check.map((c,i)=><label className="row checkbox" key={c}><input type="checkbox" disabled={sent} checked={checks[i]}
          onChange={()=>tick(checks.map((v,j)=>j===i?!v:v))}/>{c}</label>)}
        {!sent?<button disabled={!speaking&&!draft.trim()} className="primary" onClick={()=>{submit(true);answer(good)}}>{good?'Selbstcheck abschließen':'Noch einmal üben vormerken'}</button>:
          <p role="status">{good?'Alle Punkte erfüllt.':'Im Fortschritt kannst du diese Aufgabe erneut üben.'}</p>}
      </div>}
    {localTutor&&<a href={'#tutor/'+(speaking?'role':'writing')+'/'+l.id} className="text-button"><MessagesSquare/>{speaking?'Rollenspiel mit KI':'Text mit KI besprechen'}</a>}
  </div>
}

function Glossary({lesson}:{lesson:Lesson}){
  return <details className="glossary"><summary>Wörter zum Nachschlagen</summary>
    {deck.filter(c=>c.lesson.id===lesson.id).map(card=><div key={card.id} className="row">
      <div className="grow"><strong>{card.de}</strong><p lang="en" className="muted">{card.en}</p></div>
      <Speaker file={lesson.id+'-word-'+card.index} text={card.de}/><SaveWord card={card}/>
    </div>)}
  </details>
}

function Exercise({lesson:l,skill,advance}:{lesson:Lesson;skill:Skill;advance:()=>void}){
  const {set}=useStudy()
  const [result,grade]=useState<boolean|null>(null)
  function answer(ok:boolean){
    if(result!==null)return
    grade(ok)
    set(s=>assess(s,l,skill,ok))
  }
  return <div className="panel exercise stack">
    <h2 className="row"><SkillIcon skill={skill}/>{skills[skill]}</h2>
    {skill==='reading'&&<>
      <p className="passage">{l.reading}</p><details><summary>Text anhören</summary><Player file={l.id+'-reading'}/></details>
      <Glossary lesson={l}/><Choice quiz={l.read} answer={answer}/>
    </>}
    {skill==='listening'&&<>
      <p>Hör dir die Nachricht an und beantworte die Frage.</p>
      <Player file={l.id+'-listening'}/>
      <details><summary>Transkript anzeigen</summary><p>{l.listening}</p></details>
      <Choice quiz={l.listen} answer={answer}/>
      <a href={'#dictation/'+l.id} className="text-button">Diese Nachricht als Diktat üben</a>
    </>}
    {skill==='grammar'&&<>
      <Grammar item={l.grammar} answer={answer}/>
      <a className="text-button" href={'#syntax/'+l.id}>Satzbau zur Lektion üben</a>
    </>}
    {skill==='lab'&&l.lab&&<>
      <pre tabIndex={0}><code>{l.lab.code}</code></pre>
      <Choice quiz={l.lab} answer={answer}/>
      {l.source&&<a className="text-button" href={l.source} target="_blank" rel="noreferrer">In Microsoft Learn nachlesen</a>}
      {localTutor&&<a href={'#tutor/'+l.track+'/'+l.id} className="text-button"><MessagesSquare/>Mit KI diskutieren</a>}
    </>}
    {(skill==='writing'||skill==='speaking')&&<Production speaking={skill==='speaking'} lesson={l} answer={answer}/>}
    {skill==='words'&&(result===null?<WordRound cards={deck.filter(c=>c.lesson.id===l.id)} onFinish={()=>answer(true)}/>:<p>Die Wiederholungen sind eingeplant.</p>)}
    {result!==null&&<div className="row wrap next"><button className="primary" onClick={advance}>Weiter <ArrowRight/></button></div>}
  </div>
}

export function LessonView({lesson:l,only,resume}:{lesson:Lesson;only?:Skill;resume?:Skill}){
  const {state,set}=useStudy()
  const list=steps(l)
  const [current,go]=useState<Skill|'end'>(only||resume||nextStep(state,l))
  const [pending,queue]=useState(()=>{
    const remaining=list.filter(k=>!state.done[keyFor(l,k)])
    return remaining.length?remaining:list
  })
  const [round,increment]=useState(0)
  useEffect(()=>{
    if(!only)set(s=>({...s,last:l.id}))
  },[l,only,set])
  function move(step:Skill|'end'){
    go(step);increment(n=>n+1)
    window.scrollTo(0,0)
    document.querySelector<HTMLElement>('main h1')?.focus()
  }
  const next= recommended(state)
  const exit=only?'#practice/'+only:'#courses/'+l.track
  return <main className="narrow stack lesson">
    <a className="text-button" href={exit}><ChevronLeft/>{only?skills[only]:tracks[l.track].full}</a>
    <h1 tabIndex={-1}>{l.title}</h1>
    {!only&&<nav aria-label="Aufgaben" className="steps">{list.map(k=>
      <button key={k} className={state.done[keyFor(l,k)]?'done':''} aria-current={k===current?'step':undefined}
        onClick={()=>{if(current!==k)move(k)}}>{state.done[keyFor(l,k)]?<Check/>:<SkillIcon skill={k}/>}{skills[k]}</button>)}</nav>}
    {current!=='end'?<Exercise key={current+round} lesson={l} skill={current} advance={()=>{
      const remaining=pending.filter(k=>k!==current)
      queue(remaining)
      if(only||!remaining.length){move('end');return}
      move(remaining.find(k=>list.indexOf(k)>list.indexOf(current))??remaining[0])
    }}/>:<div className="panel stack finish">
      <CircleCheck size={52} color="var(--green)"/>
      <h2>{only?'Übung geschafft!':'Lektion abgeschlossen!'}</h2>
      <p>Du findest deine Übungen und offenen Wiederholungen im Fortschritt.</p>
      <div className="row wrap">
        <a className="primary" href={only?exit:next===l?'#courses':'#lesson/'+next.id}>{only?'Weitere Übungen':next===l?'Zu den Lektionen':'Nächste Lektion'}<ArrowRight/></a>
        <a className="secondary" href="#progress">Fortschritt ansehen</a>
      </div>
      <button className="text-button" onClick={()=>{queue(list);move(only||'reading')}}><RotateCcw/>Wiederholen</button>
    </div>}
    {current!=='end'&&<small className="row"><Info size={16}/> Lernfortschritt und Schreibentwürfe bleiben in diesem Browser.</small>}
  </main>
}
