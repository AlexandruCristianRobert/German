import { CourseContext, CourseNext } from './CourseNext'
import { useContext, useRef, useState } from 'react'
import { ArrowRight, Check, MessagesSquare, RotateCcw } from 'lucide-react'
import { GermanKeys } from './GermanKeys'
import { localDay } from './learning'
import { answerReading, draftSummary, finishSummary, fitsSummary, logFor, points, resetReading, wordCount } from './readerLogic'
import { summaryLimit, type Article } from './readerTypes'
import { useStudy } from './store'
import { localTutor } from './ui'

type TaskProps={article:Article;index:number;showText:(i:number)=>void;move:(i:number)=>void}

function Summary({article:a,move}:Pick<TaskProps,'article'|'move'>){
  const {state,set}=useStudy()
  const course=useContext(CourseContext)
  const entry=logFor(state,a.id)
  const {responses}=entry
  return <>
    <div className="row between wrap"><h2>{points(a,responses)} von 6 Punkten</h2><small>Bestwert {entry.best} / 6</small></div>
    <div className="row wrap reader-review">
      {responses.map((r,i)=>{
        const q=a.questions[i]
        const score=Number(q.correct===r.choice)+Number(q.paragraph===r.paragraph)
        return <button className="secondary" key={i} onClick={()=>move(i)}>Frage {i+1} · {score}/2</button>
      })}
    </div>
    <button className="text-button" onClick={()=>{
      if(!confirm('Die drei bisherigen Antworten zurücksetzen? Dein Bestwert und deine Kurzfassung bleiben erhalten.'))return
      set(s=>resetReading(s,a.id))
      move(0)
    }}><RotateCcw/>Fragen erneut versuchen</button>
    <CourseNext/>
    {course&&<small>Freiwillig · Mit einer Kurzfassung kannst du das Schreiben vertiefen.</small>}
    <SummaryEditor article={a}/>
    {!course&&<a className="text-button" href="#lesen">Weitere Texte<ArrowRight/></a>}
  </>
}

export function SummaryEditor({article:a}:Pick<TaskProps,'article'>){
  const {state,set,now}=useStudy()
  const {draft,writingDay,responses}=logFor(state,a.id)
  const amount=wordCount(draft)
  const day=localDay(now)
  const [review,check]=useState<{day:string;draft:string;checked:boolean[]}>()
  const checked=review?.day===day&&review.draft===draft?review.checked:[]
  const editor=useRef<HTMLTextAreaElement>(null)
  function edit(value:string){
    check(undefined)
    set(s=>draftSummary(s,a.id,value))
  }
  const ready=fitsSummary(amount)&&a.writing.checks.every((_,i)=>checked[i])
  return <>
    <h3>Deine Kurzfassung</h3>
    <p>{a.writing.task}</p>
    <textarea aria-label="Deine Kurzfassung" ref={editor} rows={7} maxLength={summaryLimit} value={draft}
      aria-describedby="reader-count" onChange={e=>edit(e.target.value)}/>
    <div className="row between wrap">
      <small id="reader-count">{amount} {amount===1?'Wort':'Wörter'} · Ziel 55–85{draft.length>=summaryLimit?' · Zeichenlimit erreicht':''}</small>
      {fitsSummary(amount)&&<Check aria-label="Wortzahl erreicht"/>}
    </div>
    <GermanKeys editor={editor} change={edit}/>
    <details><summary>Mit einem Beispiel vergleichen</summary><p>{a.writing.model}</p></details>
    {localTutor&&draft.trim()&&<a className="text-button" href={'#tutor/writing/lesen/'+a.id}><MessagesSquare/>Kurzfassung mit KI prüfen</a>}
    {responses.length<3?<small>Nach den drei Fragen kannst du die Kurzfassung abschließen.</small>:
      writingDay===day?<p role="status" className="feedback good">Kurzfassung heute abgeschlossen. Du kannst sie weiter überarbeiten.</p>:<>
      <h3>Prüfe deinen Text</h3>
      {a.writing.checks.map((text,i)=><label className="checkbox row" key={i}>
        <input type="checkbox" checked={!!checked[i]} onChange={e=>{
          const next=[...checked]
          next[i]=e.target.checked
          check({day,draft,checked:next})
        }}/>{text}
      </label>)}
      <small>Schreib 55 bis 85 Wörter und bestätige alle drei Punkte. Nach Änderungen prüfst du den Text erneut.</small>
      <button className="primary" disabled={!ready} onClick={()=>set(s=>day===localDay()?finishSummary(s,a,draft,checked):s)}>Kurzfassung abschließen</button>
    </>}
  </>
}

function shuffled(){
  const order=[0,1,2]
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[order[j],order[i]]=[order[i],order[j]]
  }
  return order
}

export function ReadingTasks({article:a,index,showText,move}:TaskProps){
  const {state,set}=useStudy()
  const [order]=useState(shuffled)
  const [choice,choose]=useState(-1)
  const [paragraph,pick]=useState(-1)
  const result=useRef<HTMLHeadingElement>(null)
  const reply=logFor(state,a.id).responses[index]
  if(index===3)return <Summary article={a} move={move}/>
  const q=a.questions[index]
  if(reply){
    const understood=reply.choice===q.correct
    const found=reply.paragraph===q.paragraph
    return <>
      <small>Frage {index+1} von 3</small>
      <h2 tabIndex={-1} ref={result}>{Number(understood)+Number(found)} von 2 Punkten</h2>
      <strong>{q.prompt}</strong>
      <div className={'feedback '+(understood?'good':'review')}>
        <strong>{understood?'Richtig verstanden':'Deine Antwort'}</strong>
        <p>{q.choices[reply.choice]}</p>
        {!understood&&<p><b>Richtig wäre</b><br/>{q.choices[q.correct]}</p>}
      </div>
      <div className={'feedback '+(found?'good':'review')}>
        <strong>{found?'Beleg gefunden · Absatz '+(q.paragraph+1):'Absatz '+(q.paragraph+1)+' statt '+(reply.paragraph+1)}</strong>
        <p>„{q.quote}“</p>
      </div>
      <p>{q.why}</p>
      <div className="row between wrap">
        <button className="text-button" onClick={()=>showText(q.paragraph)}>Textstelle zeigen</button>
        <button className="primary" onClick={()=>move(index+1)}>{index===2?'Zur Auswertung':'Nächste Frage'}<ArrowRight/></button>
      </div>
    </>
  }
  return <>
    <div className="row between wrap"><span className="badge">Frage {index+1} von 3</span><small>Verstehen und belegen</small></div>
    <h2>{q.prompt}</h2>
    <div className="stack choices" role="group" aria-label="Antwort auswählen">
      {order.map((i,n)=><button className="choice" key={i} aria-pressed={i===choice} onClick={()=>choose(i)}>
        <span aria-hidden="true">{'ABC'[n]}</span>{q.choices[i]}
      </button>)}
    </div>
    <strong>Welcher Absatz belegt deine Antwort?</strong>
    <div className="reader-locations" role="group" aria-label="Beleg auswählen">
      {a.paragraphs.map((_,i)=><button key={i} className="choice" aria-pressed={paragraph===i}
        aria-label={'Absatz '+(i+1)} onClick={()=>pick(i)}>{i+1}</button>)}
    </div>
    <button className="primary" disabled={choice===-1||paragraph===-1} onClick={()=>{
      set(s=>answerReading(s,a,index,{choice,paragraph}))
      requestAnimationFrame(()=>result.current?.focus())
    }}>Antwort prüfen</button>
  </>
}
