import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, CircleCheck, Compass, Flag, PencilLine, RotateCw, Route } from 'lucide-react'
import { findLesson, trackKeys, tracks } from './content'
import { activity, chapterPath, courses, inspect, nextChapter, nextLink, outcome, pendingStep, remember, selectChapter, setSentence, stepPath, totals } from './courseLogic'
import { chapterTrack, isMode, sentenceLimit, type Chapter, type CourseMode } from './routeTypes'
import { useStudy } from './store'
import { Speaker } from './Media'
import { Exercise, LessonContext } from './Lesson'
import { CourseContext } from './CourseNext'
import { GermanKeys } from './GermanKeys'
import { OwnCapture } from './OwnCapture'
import { blankDraft } from './ownTypes'
import type { Skill } from './types'
import './course.css'

type Selection={mode:CourseMode;c:Chapter}
type View=(path:string)=>ReactNode
const name=(mode:CourseMode)=>mode==='mix'?'Gemischt':tracks[mode].title

function CourseHeader({mode,c}:Selection){
  const {state}=useStudy()
  const {done,total,weak}=totals(state,mode)
  return <>
    <div className="row wrap between">
      <h1 className="row"><Route/>B2-Kurs</h1>
      <strong className="course-total">{done} von {total} Übungen</strong>
    </div>
    <p>Jedes Kapitel führt in vier Schritten zu einem Gespräch, einem Text oder einem Kurzvortrag. Was du schon geübt hast, zählt mit.</p>
    <div className="row wrap between">
      <nav className="tabs row wrap" aria-label="Kurs wählen">
        {(['mix',...trackKeys] as const).map(key=><a key={key} href={'#kurs/'+key} aria-current={mode===key?'page':undefined}>{name(key)}</a>)}
      </nav>
      {weak>0&&<a href={chapterPath(mode,c)+'/wiederholen'} className="text-button"><RotateCw/>Noch üben ({weak})</a>}
    </div>
  </>
}

function ChapterList({mode,c}:Selection){
  const {state}=useStudy()
  const list=courses[mode]
  const current=list.indexOf(c)
  const {chapters}=totals(state,mode)
  const rows=list.map((item,i)=>{
    const {count,complete}=inspect(state,item)
    return <a className="row course-chapter" key={item.id} href={chapterPath(mode,item)}
      aria-current={c===item?'step':undefined}>
      <span className="course-num">{complete?<Check aria-label="Bearbeitet"/>:i+1}</span>
      <span className="grow">
        {mode==='mix'&&<small>{tracks[chapterTrack(item.id)].title}</small>}
        <strong>{item.title}</strong>
      </span>
      <small>{count}/4</small>
    </a>
  })
  return <nav className="panel course-map" aria-labelledby="course-map">
    <div className="row between"><h2 id="course-map">Alle Kapitel</h2><small>{chapters} / {list.length}</small></div>
    {mode!=='mix'?rows:courses.alltag.map((_,i)=>{
      const start=i*3
      const part=list.slice(start,start+3)
      return <details key={i} open={Math.floor(current/3)===i}>
        <summary>Kapitel {start+1} bis {start+3} <span>{part.filter(ch=>inspect(state,ch).complete).length}/3</span></summary>
        {rows.slice(start,start+3)}
      </details>
    })}
  </nav>
}

function Steps({mode,c}:Selection){
  const {state}=useStudy()
  const {marks,complete,count}=inspect(state,c)
  const pending=pendingStep(state,c)
  return <section className="panel course-steps">
    <div className="row wrap between">
      <h2>Deine Aufgaben</h2><span className="badge">{count} von 4 bearbeitet</span>
    </div>
    <ol>{c.steps.map((item,i)=><li key={item.path}>
      <a className={'row course-item '+marks[i]} href={stepPath(mode,c,i)} aria-current={pending===i?'step':undefined}>
        <span className="course-num">{marks[i]==='open'?i+1:marks[i]==='review'?<RotateCw/>:<Check/>}</span>
        <span className="grow">
          <small>{activity(item.path)}{marks[i]==='review'?' · Noch üben':marks[i]==='practised'?' · Bearbeitet':i===pending?' · Als Nächstes':''}</small>
          <strong>{item.title}</strong>
        </span>
        <ChevronRight aria-hidden="true"/>
      </a>
    </li>)}</ol>
    {complete&&<a className="secondary" href={chapterPath(mode,c)+'/ziel'}>Zum Rückblick<ArrowRight/></a>}
  </section>
}

function Phrase({c,edit=false}:{c:Chapter;edit?:boolean}){
  const {state,set}=useStudy()
  const input=useRef<HTMLTextAreaElement>(null)
  const text=state.courseSentences?.[c.id]??''
  function change(value:string){set(s=>setSentence(s,c.id,value))}
  return <section className="panel stack course-phrase">
    <div className="row between">
      <h2>So kannst du es sagen</h2><Speaker file={'kurs-'+c.id} text={c.phrase}/>
    </div>
    <p lang="de">„{c.phrase}“</p>
    {edit?<>
      <label htmlFor="course-sentence">Deine Variante</label>
      <span id="course-instruction">Übertrage die Formulierung auf eine andere Situation aus deinem Alltag oder deiner Arbeit.</span>
      <textarea id="course-sentence" ref={input} rows={3} value={text} maxLength={sentenceLimit}
        aria-describedby="course-instruction course-save" onChange={e=>change(e.target.value)}/>
      <GermanKeys editor={input} change={change}/>
      <small id="course-save">Freiwillig · Dein Satz bleibt in diesem Browser und in deiner Sicherung.</small>
    </>:text&&<div className="soft"><strong>Deine Variante</strong><p className="prewrap">{text}</p></div>}
    <OwnCapture draft={{...blankDraft(chapterTrack(c.id)),example:edit&&text.trim()?text.trim():c.phrase}}
      label={edit&&text.trim()?'Karte erstellen aus deiner Variante':'Karte erstellen aus dem Beispielsatz'}/>
  </section>
}

function Overview({mode,c}:Selection){
  const {state}=useStudy()
  const list=courses[mode]
  const index=list.indexOf(c)
  const track=chapterTrack(c.id)
  const {complete,count}=inspect(state,c)
  const chapter=nextChapter(state,mode,c)
  const resume=state.course?.chapter===c.id||count>0
  return <main className="stack course-board">
    <CourseHeader mode={mode} c={c}/>
    <div className="course-grid">
      <div className="stack">
        <section className={'course-lead '+track}>
          <div className="stack">
            <strong>Kapitel {index+1} von {list.length} · {tracks[track].title}</strong>
            <h2>{c.title}</h2>
            <p>{c.goal}</p>
            <a className="primary" href={complete&&chapter?chapterPath(mode,chapter):nextLink(state,mode,c)}>
              {complete?chapter?'Nächstes offenes Kapitel':'Zum Kursabschluss':resume?'Kapitel fortsetzen':'Kapitel starten'}<ArrowRight/>
            </a>
          </div>
          <img alt="" src={'./'+track+'.svg'}/>
        </section>
        <Steps mode={mode} c={c}/>
        <Phrase c={c}/>
      </div>
      <div className="stack">
        <ChapterList mode={mode} c={c}/>
        <div className="row wrap between">
          <a className="text-button" href={'#courses/'+track}><BookOpen/>Lektionen</a>
          <a className="text-button" href={chapterPath(mode,c)+'/saetze'}><PencilLine/>Meine Sätze</a>
        </div>
      </div>
    </div>
  </main>
}

function ReturnLink({mode,c}:Selection){
  return <a className="text-button" href={chapterPath(mode,c)}><ChevronLeft/>Zur Kapitelübersicht</a>
}
function Review({mode,c}:Selection){
  const {state}=useStudy()
  const list=courses[mode]
  const retry=list.flatMap((item,i)=>item.steps.flatMap((task,j)=>
    outcome(state,task.path)==='review'?[{task,i,to:stepPath(mode,item,j)}]:[]))
  return <main className="narrow stack course-board">
    <ReturnLink mode={mode} c={c}/>
    <h1>Noch üben · {name(mode)}</h1>
    <p>Hier findest du Aufgaben mit Fehlern oder unsicheren Antworten. Bei Hörbeiträgen und Lesetexten zählt dein bestes Ergebnis.</p>
    <div className="panel course-steps">
      {retry.length?retry.map(({task,i,to})=><a key={task.path} className="row course-item review" href={to}>
        <span className="course-num"><RotateCw/></span>
        <div className="grow"><small>Kapitel {i+1} · {activity(task.path)}</small><strong>{task.title}</strong></div>
        <ChevronRight/>
      </a>):<p>Aktuell ist hier keine Aufgabe zur Wiederholung markiert.</p>}
    </div>
  </main>
}
function Sentences({mode,c}:Selection){
  const {state}=useStudy()
  const list=courses[mode].filter(item=>!!state.courseSentences?.[item.id]?.trim())
  return <main className="narrow stack course-board">
    <ReturnLink mode={mode} c={c}/>
    <h1>Meine Sätze · {name(mode)}</h1>
    <p>Am Ende jedes Kapitels kannst du eine Formulierung in einer eigenen Situation ausprobieren. Übe sie hier aus dem Gedächtnis.</p>
    {!list.length&&<p className="soft">Für diesen Kurs hast du noch keine eigenen Sätze geschrieben.</p>}
    {list.map(item=><section className="panel stack" key={item.id}>
      <h2>{item.title}</h2>
      <p>{item.goal}</p>
      <details>
        <summary>Deine Variante zeigen</summary>
        <p className="prewrap">{state.courseSentences![item.id]}</p>
      </details>
      <a className="text-button" href={chapterPath(mode,item)+'/ziel'}>Satz überarbeiten<ChevronRight/></a>
    </section>)}
  </main>
}

function Recap({mode,c}:Selection){
  const {state}=useStudy()
  const finished=inspect(state,c).complete
  const next=nextChapter(state,mode,c)
  const all=totals(state,mode)
  const weak=c.steps.filter(t=>outcome(state,t.path)==='review')
  return <main className="narrow stack course-board">
    <ReturnLink mode={mode} c={c}/>
    <section className="panel stack course-done">
      <span className="row"><Flag/> {name(mode)} · {all.chapters} von {courses[mode].length} Kapiteln</span>
      <h1>{!finished?'Deine Formulierung':next?'Kapitel bearbeitet':'Kurs bearbeitet'}</h1>
      <h2>{c.title}</h2>
      <p>{c.goal}</p>
      <p>Erkläre einer anderen Person in zwei Sätzen, wie du vorgehen würdest. Verwende dabei einen neuen Ausdruck aus dem Kapitel.</p>
      {finished&&!next&&<p>Du hast alle {all.total} Aufgaben dieses Kurses geübt. Deine Ergebnisse zeigen, was du noch festigen kannst.</p>}
    </section>
    {weak.length>0&&<section className="panel course-steps">
      <h2>Noch üben</h2>
      {weak.map(item=><a className="row course-item review" href={stepPath(mode,c,c.steps.indexOf(item))} key={item.path}>
        <span className="course-num"><RotateCw/></span>
        <div className="grow"><small>{activity(item.path)}</small><strong>{item.title}</strong></div><ChevronRight/>
      </a>)}
    </section>}
    <Phrase c={c} edit/>
    <div className="row wrap between">
      <a className="text-button" href={chapterPath(mode,c)+'/saetze'}><PencilLine/>Meine Sätze</a>
      {!finished?<a className="primary" href={nextLink(state,mode,c)}>Kapitel fortsetzen<ArrowRight/></a>:
        next?<a className="primary" href={chapterPath(mode,next)}>Weiter zu „{next.title}“<ArrowRight/></a>:
        all.weak?<a className="primary" href={chapterPath(mode,c)+'/wiederholen'}>Noch üben ({all.weak})<RotateCw/></a>:
        <a className="primary" href={mode==='mix'?'#plan':'#kurs/mix'}>{mode==='mix'?'Zur Tagesrunde':'Zum gemischten Kurs'}<ArrowRight/></a>}
    </div>
  </main>
}

function GuidedExercise({mode,c,index,page}:Selection&{index:number;page:View}){
  const {state,set}=useStudy()
  const task=c.steps[index]
  const [kind,id,skill]=task.path.split('/')
  const lesson=kind==='drill'?findLesson(id):undefined
  const completed=outcome(state,task.path)!=='open'
  const {complete}=inspect(state,c)
  const href=nextLink(state,mode,c,index)
  const [alreadyDone]=useState(completed)
  const guard=useRef<(()=>boolean)|null>(null)
  function checkLeave(e:MouseEvent<HTMLElement>){
    if((e.target as Element).closest('a')&&guard.current&&!guard.current())e.preventDefault()
  }
  const label=complete?'Zum Rückblick':'Im Kurs weiter'
  useEffect(()=>{
    set(s=>remember(s,{mode,chapter:c.id,index}))
  },[mode,c.id,index,set])
  return <CourseContext.Provider value={{href,label,completed,guard}}>
    <div className="guided-view">
      <nav className="course-strip" aria-label="Kursnavigation" onClick={checkLeave}>
        <div className="row wrap between">
          <ReturnLink mode={mode} c={c}/>
          <strong>Kapitel {courses[mode].indexOf(c)+1} · Aufgabe {index+1} von 4</strong>
          {completed&&alreadyDone?<a className="text-button" href={href}>{label}<ChevronRight/></a>:
            completed?<span className="row"><CircleCheck size={18}/>Bearbeitet</span>:
            href!==stepPath(mode,c,index)&&<a className="text-button" href={href}>Später<ChevronRight/></a>}
        </div>
        <div className="row"><Compass aria-hidden="true"/><p><strong>{task.title}</strong> · {task.tip}</p></div>
      </nav>
      {lesson?<main className="narrow stack">
        <h1>{lesson.title}</h1>
        <LessonContext lesson={lesson} skill={skill as Skill}/>
        <Exercise lesson={lesson} skill={skill as Skill} advance={()=>{location.hash=href}}/>
      </main>:page(task.path)}
    </div>
  </CourseContext.Provider>
}

export default function GuidedCourse({mode:filter,chapter,action,page}:{mode?:string;chapter?:string;action?:string;page:View}){
  const {state}=useStudy()
  const mode=isMode(filter)?filter:state.course?.mode??state.focus
  const c=selectChapter(state,mode,chapter)
  // A restored sentence may predate the exercise data. Keep the editor
  // open while the learner clears and replaces the text.
  const [restoredSentence]=useState(()=>!!state.courseSentences?.[c.id])
  if(chapter==='saetze')return <Sentences mode={mode} c={c}/>
  if(chapter==='wiederholen')return <Review mode={mode} c={c}/>
  if(chapter===c.id&&isMode(filter)){
    if(action==='saetze')return <Sentences mode={mode} c={c}/>
    if(action==='wiederholen')return <Review mode={mode} c={c}/>
    if(action&&/^[1-4]$/.test(action))return <GuidedExercise mode={mode} c={c} index={Number(action)-1} page={page}/>
    if(action==='ziel'&&(inspect(state,c).complete||restoredSentence))return <Recap mode={mode} c={c}/>
  }
  return <Overview mode={mode} c={c}/>
}
