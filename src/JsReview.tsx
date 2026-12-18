import { CourseNext } from './CourseNext'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, Check, Eye, PencilLine } from 'lucide-react'
import { GermanKeys } from './GermanKeys'
import { creditJs, draftFor, noteProblem, updateJs, wordCount } from './jsPractice'
import { jsLimits, type JsTask } from './jsTypes'
import { localDay, normalize } from './learning'
import { useStudy } from './store'
import './jsReview.css'

type Props={task:JsTask;passed:boolean;next:string}

export function JsReview(props:Props){
  return <Review key={props.task.id} {...props}/>
}

function Review({task,passed,next}:Props){
  const {state,set,now}=useStudy()
  const draft=draftFor(state,task)
  const lang=task.language
  const [before,after]=lang.sentence.split('___')
  const answer=lang.answers.find(value=>normalize(value)===normalize(draft.gap))
  const [confirmed,confirm]=useState(answer)
  const [error,warn]=useState(false)
  const [hint,reveal]=useState(false)
  const [writing,write]=useState(!!draft.note)
  const [review,compare]=useState(false)
  const [checks,tick]=useState([false,false])
  const [submitted,finish]=useState(false)
  const gap=useRef<HTMLInputElement>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  const message=useRef<HTMLHeadingElement>(null)
  const result=useRef<HTMLHeadingElement>(null)
  const solved=!!answer&&confirmed===answer
  const count=wordCount(draft.note)
  const problem=noteProblem(task,draft.note)
  const ready=passed&&solved&&!problem
  const done=ready&&submitted&&draft.day===localDay(now)

  // Remote edits also invalidate the confirmations. Keep the written answer
  // available for revision even when the code needs another test run.
  useLayoutEffect(()=>{
    tick(old=>old.some(Boolean)?[false,false]:old)
    finish(false)
  },[draft.source,draft.gap,draft.note,passed])
  useLayoutEffect(()=>{compare(false)},[draft.source,passed,solved])

  function editGap(value:string){
    confirm(undefined)
    warn(false)
    set(s=>updateJs(s,task,draft,{gap:value}))
  }
  function checkGap(){
    if(!answer){warn(true);gap.current?.focus();return}
    confirm(answer)
    write(true)
    requestAnimationFrame(()=>message.current?.focus())
  }
  function editNote(note:string){
    write(true)
    set(s=>updateJs(s,task,draft,{note}))
  }
  function save(){
    if(!ready||!checks.every(Boolean))return
    const date=new Date()
    set(s=>creditJs(s,task,draft,passed,checks,date))
    finish(true)
    requestAnimationFrame(()=>result.current?.focus())
  }

  return <section className="panel stack js-review" aria-labelledby="js-review">
    <div className="row wrap between">
      <h2 tabIndex={-1} id="js-review">Die Änderung erklären</h2>
      {passed&&<span className="badge"><Check/>Tests bestanden</span>}
    </div>
    {!passed&&<p className="soft">Du kannst deine Antwort schon vorbereiten. Für den Abschluss muss dein aktueller Code alle Tests bestehen.</p>}
    {solved?<div className="feedback good stack" id="js-gap-solution">
      <strong>{before}<mark>{answer}</mark>{after}</strong>
      <p>{lang.why}</p>
      <button className="text-button" type="button" onClick={()=>{
        reveal(false);editGap('')
        requestAnimationFrame(()=>gap.current?.focus())
      }}>Lücke erneut üben</button>
    </div>:<form className="stack" onSubmit={event=>{event.preventDefault();checkGap()}}>
      <p className="js-review-cloze" id="js-sentence">{before}<span role="img" aria-label="Lücke"><mark>…</mark></span>{after}</p>
      <p id="js-cue">{lang.cue}</p>
      <label>Fehlender Ausdruck
        <input ref={gap} type="text" lang="de" spellCheck={false} autoCorrect="off" autoCapitalize="off"
          autoComplete="off" maxLength={jsLimits.gap} value={draft.gap} aria-invalid={error}
          aria-describedby={'js-sentence js-cue'+(error?' js-gap-error':'')} onChange={event=>editGap(event.target.value)}/>
      </label>
      <GermanKeys editor={gap} change={editGap}/>
      {error&&<p className="warning" role="alert" id="js-gap-error">Noch nicht die gesuchte Form. Prüfe den Hinweis und ergänze nur die Lücke.</p>}
      {hint&&<p role="status" className="soft">Setze „{lang.answers[0]}“ ein.</p>}
      <div className="row between wrap">
        <button type="submit" className="primary" disabled={!draft.gap.trim()}>Ausdruck prüfen<ArrowRight/></button>
        {!hint&&<button type="button" className="text-button" onClick={()=>{reveal(true);warn(false);gap.current?.focus()}}>
          <Eye/>Lösung zeigen
        </button>}
      </div>
    </form>}
    {(solved||writing||draft.note)&&<div className="stack js-review-message">
      <h3 ref={message} tabIndex={-1} aria-describedby={solved?'js-gap-solution':undefined}>Die Nachricht formulieren</h3>
      <p id="js-team-task">{lang.task}</p>
      <label>Deine Nachricht
        <textarea rows={4} ref={editor} value={draft.note} maxLength={jsLimits.note} lang="de"
          placeholder="Erkläre die Änderung in eigenen Worten …" aria-describedby="js-team-task js-team-count js-team-help"
          onChange={event=>editNote(event.target.value)}/>
      </label>
      <div className="row wrap between">
        <GermanKeys editor={editor} change={editNote}/>
        <small id="js-team-count">{count} {count===1?'Wort':'Wörter'} · mindestens 12</small>
      </div>
      {!draft.note&&<button className="text-button" type="button" onClick={()=>{
        editNote(lang.starter.trimEnd()+' ')
        editor.current?.focus()
      }}><PencilLine/>Satzanfang einsetzen</button>}
      <small id="js-team-help" role="status">{!solved?'Prüfe zuerst den fehlenden Ausdruck.':problem&&draft.note?problem:''}</small>
      {!review?<button type="button" className="primary" disabled={!ready} onClick={()=>{
        compare(true)
        requestAnimationFrame(()=>result.current?.focus())
      }}>Mit Beispiel vergleichen<ArrowDown/></button>:<div className="stack soft js-review-checks">
        <h3 ref={result} tabIndex={-1}>{done?'Aufgabe abgeschlossen':'Beispiel und Selbstkontrolle'}</h3>
        <p>{lang.model}</p>
        {done?<>
          <p>Die Aufgabe zählt heute einmal für dein Tagesziel. Deine Nachricht kannst du weiter bearbeiten.</p>
          <CourseNext><a className="primary" href={next}>Nächste Aufgabe<ArrowRight/></a></CourseNext>
        </>:<>
          <p>Vergleiche die Aussage mit deiner eigenen Lösung. Prüfe nach jeder Änderung beide Punkte erneut.</p>
          {lang.checklist.map((line,i)=><label className="row checkbox" key={line}>
            <input type="checkbox" checked={checks[i]} disabled={!ready}
              onChange={()=>tick(values=>values.map((value,j)=>j===i?!value:value))}/>
            {line}
          </label>)}
          <button type="button" className="primary" disabled={!ready||!checks.every(Boolean)} onClick={save}>
            Aufgabe abschließen<Check/>
          </button>
        </>}
      </div>}
    </div>}
  </section>
}
