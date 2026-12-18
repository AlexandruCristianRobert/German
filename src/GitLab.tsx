import { CourseNext, OutsideCourse } from './CourseNext'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronLeft, GitBranch, MessagesSquare, PencilLine } from 'lucide-react'
import { gitTasks } from './content/git'
import { findLesson, tracks } from './content'
import { gitLessons, gitLimits, type GitDraft, type GitScenario } from './gitTypes'
import { creditGit, draftFor, noteReady, replayGit, updateGit, wordCount } from './gitPractice'
import { accepted, localDay } from './learning'
import { useStudy } from './store'
import { GitConsole } from './GitConsole'
import { GitView } from './GitView'
import { GermanKeys } from './GermanKeys'
import { localTutor } from './ui'
import './git.css'

function Discussion({task}:{task:GitScenario}){
  const lesson=gitLessons[task.id]
  if(!localTutor)return null
  return <a className="text-button" href={'#tutor/code/'+lesson+'/git-'+task.id}>
    <MessagesSquare/>Git mit KI besprechen
  </a>
}

type WritingProps={
  task:GitScenario
  draft:GitDraft
  next:GitScenario
  back:()=>void
}

function TeamMessage({task,draft,next,back}:WritingProps){
  const {set,now}=useStudy()
  const lang=task.language
  const gap=useRef<HTMLInputElement>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const compare=useRef<HTMLHeadingElement>(null)
  const [text,change]=useState('')
  const [showHint,hint]=useState(false)
  const [error,warn]=useState(false)
  const [review,check]=useState(false)
  const [complete,finish]=useState(false)
  const [checks,tick]=useState([false,false])
  const ready=noteReady(task,draft.note)
  const correct=accepted(draft.gap??'',lang.answers)
  const done=complete&&draft.day===localDay(now)
  // A new message can also arrive from another tab, bypassing edit().
  useLayoutEffect(()=>{
    tick([false,false])
    finish(false)
  },[draft.note,draft.gap])
  function edit(note:string){
    set(s=>updateGit(s,task.id,draft,{note}))
  }
  function submit(){
    const answer=lang.answers.find(value=>accepted(text,[value]))
    if(!answer){warn(true);gap.current?.select();return}
    set(s=>updateGit(s,task.id,draft,{gap:answer}))
    requestAnimationFrame(()=>heading.current?.focus())
  }
  function save(){
    const date=new Date()
    set(s=>creditGit(s,task,draft,checks.every(Boolean),date))
    finish(true)
    requestAnimationFrame(()=>compare.current?.focus())
  }
  return <section className="panel stack git-write">
    <div className="row between wrap">
      <button className="text-button" onClick={back}><ArrowLeft/>Zur Simulation</button>
      <span className="badge"><Check/>Git-Ziele erfüllt</span>
    </div>
    <h2>Die Änderung erklären</h2>
    {!correct?<form className="stack" onSubmit={event=>{event.preventDefault();submit()}}>
      <p className="git-sentence" id="git-sentence">{lang.sentence.split('___')[0]}<mark>…</mark>{lang.sentence.split('___')[1]}</p>
      <p id="git-cue">{lang.cue}</p>
      {showHint&&<div className="soft" role="status">Setze „{lang.answers[0]}“ ein.</div>}
      <label>Fehlender Ausdruck
        <input ref={gap} type="text" value={text} autoComplete="off" autoCapitalize="off" maxLength={100}
          aria-describedby="git-sentence git-cue" aria-invalid={error} onChange={event=>{change(event.target.value);warn(false)}}/>
      </label>
      <GermanKeys editor={gap} change={value=>{change(value);warn(false)}}/>
      {error&&<p role="alert" className="warning">Lies die Vorgabe noch einmal. Schreibe nur den fehlenden Teil.</p>}
      <div className="row between wrap">
        <button type="submit" className="primary" disabled={!text.trim()}>Ausdruck prüfen<ArrowRight/></button>
        {!showHint&&<button type="button" className="text-button" onClick={()=>{hint(true);gap.current?.focus()}}>Lösung zeigen</button>}
      </div>
    </form>:<>
      <div className="git-success stack">
        <strong>{lang.sentence.replace('___',draft.gap!)}</strong><p>{lang.why}</p>
      </div>
      <h3 ref={heading} tabIndex={-1}>Deine Nachricht ans Team</h3>
      <p id="git-writing-task">{lang.task}</p>
      <label>Teamnachricht
        <textarea rows={4} ref={editor} lang="de" maxLength={gitLimits.note} value={draft.note} aria-describedby="git-writing-task git-word-count"
          placeholder="Formuliere deine Erklärung auf Deutsch …" onChange={event=>edit(event.target.value)}/>
      </label>
      <div className="row wrap between">
        <GermanKeys editor={editor} change={edit}/>
        <small id="git-word-count">{wordCount(draft.note)} Wörter · mindestens 8</small>
      </div>
      {!draft.note&&<button className="text-button" onClick={()=>{edit(lang.starter+' ');editor.current?.focus()}}>
        <PencilLine/>Satzanfang einsetzen
      </button>}
      {!review?<button className="primary" disabled={!ready} onClick={()=>{
        check(true)
        requestAnimationFrame(()=>compare.current?.focus())
      }}>Mit Beispiel vergleichen<ArrowDown/></button>:<div className="soft stack">
        <h3 tabIndex={-1} ref={compare}>{done?'Aufgabe abgeschlossen':'Beispiel und Selbstkontrolle'}</h3>
        <p>{lang.model}</p>
        {done?<div className="stack">
          <p>Für heute zählt diese Aufgabe einmal. Deine Nachricht bleibt in diesem Browser gespeichert.</p>
          <CourseNext><a className="primary" href={'#git/'+next.id}>Weiter zu „{next.title}“<ArrowRight/></a></CourseNext>
        </div>:<>
          <p>Überarbeite deine Nachricht bei Bedarf und prüfe beide Punkte selbst.</p>
          {lang.checklist.map((line,i)=><label className="row checkbox" key={line}>
            <input type="checkbox" checked={checks[i]} disabled={!ready} onChange={()=>tick(checks.map((v,j)=>j===i?!v:v))}/>
            {line}
          </label>)}
          <button className="primary" disabled={!ready||!checks.every(Boolean)} onClick={save}>Aufgabe abschließen<Check/></button>
        </>}
      </div>}
    </>}
    <Discussion task={task}/>
  </section>
}

function Workspace({task}:{task:GitScenario}){
  const {state,set}=useStudy()
  const draft=draftFor(state,task.id)
  const {valid,repo}=useMemo(()=>replayGit(task,draft.commands),[task,draft.commands])
  const solved=valid&&task.check(repo).every(goal=>goal.pass)
  const [writing,open]=useState(()=>solved&&!!draft.gap)
  const lesson=findLesson(gitLessons[task.id])!
  const next=gitTasks[(gitTasks.indexOf(task)+1)%gitTasks.length]
  const current=writing&&solved
  const panel=useRef<HTMLDivElement>(null)
  const diagram=useRef<HTMLDivElement>(null)
  const command=useRef<HTMLInputElement|HTMLButtonElement|null>(null)
  function jump(node:HTMLElement|null){
    node?.focus({preventScroll:true})
    node?.scrollIntoView({block:node===command.current?'center':'start'})
  }
  function switchPage(value:boolean){
    open(value)
    requestAnimationFrame(()=>jump(panel.current))
  }
  return <main className={'stack git-lab'+(current?' narrow':'')}>
    <div className="row wrap between git-top">
      <h1 className="row"><GitBranch/>Git-Labor</h1>
      <OutsideCourse><label>Git-Aufgabe
        <select value={task.id} onChange={e=>location.hash='git/'+e.target.value}>
          {gitTasks.map((item,i)=><option key={item.id} value={item.id}>
            {i+1}. {item.title}{state.git?.[item.id]?.day?' · Geübt':''}
          </option>)}
        </select>
      </label></OutsideCourse>
    </div>
    <section className="git-mission stack">
      <div className="row wrap between">
        <small>{tracks[lesson.track].title} · {task.skill}</small>
        <small>{gitTasks.filter(item=>state.git?.[item.id]?.day).length} von {gitTasks.length} geübt</small>
      </div>
      <h2>{task.title}</h2><p>{task.mission}</p>
    </section>
    <p className="muted git-notice">Simulation im Browser. Kein Zugriff auf echte Dateien. Änderungen und Texte werden hier gespeichert. Verwende nur Übungsdaten.</p>
    <div className={current?'stack':'git-columns'} tabIndex={-1} ref={panel}>
      {current?<TeamMessage key={JSON.stringify(draft.commands)} task={task} draft={draft} next={next} back={()=>switchPage(false)}/>:<>
        <div className="stack">
          <GitConsole entry={command} task={task} draft={draft} repo={repo} valid={valid} proceed={()=>switchPage(true)}
            replace={commands=>set(s=>updateGit(s,task.id,draft,{commands}))} inspect={()=>jump(diagram.current)}/>
          <Discussion task={task}/>
        </div>
        <div className="panel stack git-diagram" ref={diagram} tabIndex={-1}>
          <GitView repo={repo}/>
          <button className="text-button git-jump" onClick={()=>jump(command.current)}><ArrowUp/>Zur Eingabe</button>
        </div>
      </>}
    </div>
    <div className="row wrap between">
      <a className="text-button" href={'#lesson/'+lesson.id+'/lab'}><ChevronLeft/>Zur Lektion „{lesson.title}“</a>
      <OutsideCourse>{!current&&<a className="text-button" href={'#git/'+next.id}>Andere Aufgabe<ArrowRight/></a>}</OutsideCourse>
    </div>
  </main>
}

export default function GitLab({exercise}:{exercise?:string}){
  const {state}=useStudy()
  const [start]=useState(()=>gitTasks.find(t=>t.id===exercise)??
    gitTasks.find(t=>state.git?.[t.id]&&!state.git[t.id].day)??gitTasks.find(t=>!state.git?.[t.id]?.day)??gitTasks[0])
  return <Workspace key={start.id} task={start}/>
}
