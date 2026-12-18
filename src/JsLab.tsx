import { OutsideCourse } from './CourseNext'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, ChevronLeft, CircleX, Code2, FlaskConical, MessagesSquare, Play } from 'lucide-react'
import { jsTasks } from './content/javascript'
import { findLesson } from './content'
import { localDay } from './learning'
import { useStudy } from './store'
import { localTutor } from './ui'
import { CodeEditor } from './CodeEditor'
import { JsReview } from './JsReview'
import { executeJs } from './jsRunner'
import { draftFor, updateJs } from './jsPractice'
import { parseTrial, passedCases, matches, difference, diagnostic, type Trial } from './jsCases'
import { jsLessons, jsLimits, type JsTask, type JsRun, type JsValue } from './jsTypes'
import './jsLab.css'

type Attempt={source:string;runs:JsRun[];issue?:ReturnType<typeof diagnostic>}
const json=(value:JsValue)=>JSON.stringify(value)
const example=(value:JsValue)=>json(value).length>65?JSON.stringify(value,null,2):json(value)
const toEditor=()=>document.getElementById('js-source')?.focus()
const toReview=()=>document.getElementById('js-review')?.focus()

function ConsoleLines({run}:{run:JsRun}){
  if(!run.logs.length)return null
  return <div className="js-logs"><strong>Konsole</strong>
    <pre tabIndex={0}><code>{run.logs.join('\n')}</code></pre>
  </div>
}

function Cases({task,attempt,copy}:{task:JsTask;attempt?:Attempt;copy:(index:number)=>void}){
  const heading=useRef<HTMLHeadingElement>(null)
  const runs=attempt?.runs
  const score=runs?task.cases.filter((item,i)=>matches(runs[i],item.expected)).length:0
  const passed=!!runs&&score===task.cases.length
  const first=runs?task.cases.findIndex((item,i)=>!matches(runs[i],item.expected)):0
  useLayoutEffect(()=>{
    if(attempt&&!attempt.issue&&(document.activeElement===document.body||document.activeElement?.closest('.lab-code')))heading.current?.focus()
  },[attempt])
  return <section className="panel stack js-cases" aria-labelledby="js-results">
    <h2 tabIndex={-1} ref={heading} id="js-results" aria-live="polite">
      {runs?score+' von '+task.cases.length+' Tests bestanden':'Testfälle'}
    </h2>
    {runs?<div className={'feedback stack '+(passed?'good':'review')}>
      {passed?<><p>{task.why}</p>
        <button className="text-button" onClick={toReview}>Zur Erklärung<ArrowRight/></button></>:
        <><p>Prüfe zuerst den Fall „{task.cases[first].label}“.</p>
          <button className="text-button" onClick={toEditor}>Zurück zum Code<ArrowRight/></button></>}
    </div>:<p className="muted">Öffne einen Fall, um die Eingabe und den erwarteten Rückgabewert zu vergleichen.</p>}
    <div className="js-case-list" key={runs?'checked':'preview'}>
      {task.cases.map((item,i)=>{
        const run=runs?.[i]
        const ok=run&&matches(run,item.expected)
        return <details key={i} open={i===first}>
          <summary>
            <span className={run?ok?'js-good':'js-miss':'js-number'}>
              {run?ok?<CheckCircle2 aria-label="Bestanden"/>:<CircleX aria-label="Abweichung"/>:i+1}
            </span>
            {item.label}
          </summary>
          <div className="stack js-detail">
            <code className="js-call">{task.entry}({example(item.input)})</code>
            <div className="js-pair">
              <div><small>Erwartet</small><code>{json(item.expected)}</code></div>
              {run&&<div className={ok?'js-good':'js-miss'}><small>Dein Ergebnis</small>
                <code>{run.error?'Fehler':run.output}</code></div>}
            </div>
            {run&&!ok&&<p className="js-miss">{difference(run,item.expected)}</p>}
            {run&&<ConsoleLines run={run}/>}
            <button type="button" className="text-button" onClick={()=>copy(i)}>Als eigenen Test übernehmen</button>
          </div>
        </details>
      })}
    </div>
    <small>Jeder Test beginnt mit einem frischen Aufruf in einer eigenen Umgebung. Die Beispiele prüfen nur diese Fälle.</small>
  </section>
}

type Probe={source:string;run:JsRun;input:JsValue;prediction?:string}

function useExperiment({task,source,blocked}:{task:JsTask;source:string;blocked:boolean}){
  const [input,edit]=useState(json(task.cases[0].input))
  const [guess,predict]=useState('')
  const [error,warn]=useState('')
  const [last,report]=useState<Probe>()
  const [busy,wait]=useState(false)
  const box=useRef<HTMLDetailsElement>(null)
  const field=useRef<HTMLTextAreaElement>(null)
  const result=useRef<HTMLDivElement>(null)
  const request=useRef<AbortController|null>(null)
  const run=last?.source===source?last:undefined
  useEffect(()=>{
    report(undefined);warn('');wait(false)
    return ()=>request.current?.abort()
  },[source])
  useLayoutEffect(()=>{
    if((run||error)&&(document.activeElement===document.body||box.current?.contains(document.activeElement)))result.current?.focus()
  },[run,error])
  function clear(){
    report(undefined)
    warn('')
  }
  function copy(index:number){
    request.current?.abort()
    wait(false)
    clear()
    edit(json(task.cases[index].input))
    predict(json(task.cases[index].expected))
    box.current!.open=true
    field.current?.focus()
    field.current?.select()
  }
  async function check(trial:Trial){
    wait(true)
    const control=request.current=new AbortController()
    try{
      const [run]=await executeJs({source,entry:task.entry,inputs:[trial.input]},control.signal)
      if(!control.signal.aborted)report({...trial,source,run})
    }catch(error){
      if(!control.signal.aborted)warn(error instanceof Error?error.message:'Der Versuch ist fehlgeschlagen.')
    }finally{
      if(!control.signal.aborted)wait(false)
    }
  }
  const output=run?.run.output
  const correct=run?.prediction===output
  const panel=<details ref={box} className="js-experiment">
    <summary><FlaskConical size={18}/> Eigener Test</summary>
    <form className="stack" onSubmit={event=>{
      event.preventDefault()
      if(busy||blocked||!source.trim())return
      clear()
      const trial=parseTrial(input,guess)
      if(typeof trial==='string')warn(trial)
      else void check(trial)
    }}>
      <p>Ändere die Eingabe und sag das Ergebnis voraus. Dieser Versuch zählt separat und bleibt nur in dieser Ansicht.</p>
      <label>Eingabe als JSON
        <textarea value={input} ref={field} rows={3} maxLength={jsLimits.input} spellCheck={false}
          autoCapitalize="off" autoCorrect="off" readOnly={busy} onChange={e=>{clear();edit(e.target.value)}}/>
      </label>
      <label>Vorhersage als JSON (optional)
        <input type="text" value={guess} maxLength={jsLimits.output} placeholder={'z. B. '+json(task.cases[0].expected)}
          autoCapitalize="off" autoCorrect="off" spellCheck={false} readOnly={busy} onChange={e=>{clear();predict(e.target.value)}}/>
      </label>
      <button className="secondary" disabled={busy||blocked||!source.trim()}><Play/>{busy?'Test läuft …':'Eigenen Test starten'}</button>
      {(error||run)&&<div tabIndex={-1} ref={result} className="js-trial-result stack" role="status">
        {error||run?.run.error?<p className="js-miss">{error||run?.run.error}</p>:<>
          <strong>{run?.prediction===undefined?'Rückgabewert':correct?'Deine Vorhersage stimmt.':'Das Ergebnis weicht von deiner Vorhersage ab.'}</strong>
          <code>{task.entry}({json(run!.input)}) → {output}</code>
        </>}
        {run&&<ConsoleLines run={run.run}/>}
      </div>}
    </form>
  </details>
  return {panel,copy,busy}
}

function Workspace({task,next}:{task:JsTask;next:string}){
  const {state,set}=useStudy()
  const draft=draftFor(state,task)
  const {source}=draft
  const [busy,wait]=useState(false)
  const [last,report]=useState<Attempt>()
  const current=source===last?.source?last:undefined
  const passed=!!current&&!busy&&passedCases(task.cases,current.runs)
  const request=useRef<AbortController|null>(null)
  const lesson=findLesson(jsLessons[task.id])!
  const trial=useExperiment({task,source,blocked:busy})
  useEffect(()=>{
    report(undefined)
    wait(false)
    return ()=>request.current?.abort()
  },[source])
  async function run(){
    if(!source.trim()||busy||trial.busy)return
    wait(true)
    const control=request.current=new AbortController()
    try{
      const runs=await executeJs({source,entry:task.entry,inputs:task.cases.map(item=>item.input)},control.signal)
      if(control.signal.aborted)return
      if(runs.length!==task.cases.length)throw Error('Die Prüfung ist unvollständig. Bitte starte sie erneut.')
      report({source,runs,issue:diagnostic(runs,source)})
    }catch(error){
      if(!control.signal.aborted)report({source,runs:[],issue:{message:error instanceof Error?error.message:'Bitte versuche es erneut.',line:undefined}})
    }finally{
      if(!control.signal.aborted)wait(false)
    }
  }
  function stop(){
    request.current?.abort()
    wait(false)
    toEditor()
  }
  return <div className="js-grid">
    <section className="panel stack js-main" aria-labelledby="js-title">
      <div className="row wrap between"><h2 id="js-title">{task.title}</h2><span className="badge">{task.skill}</span></div>
      <p>{task.mission}</p>
      <CodeEditor id="js-source" source={source} starter={task.starter} limit={jsLimits.source}
        issue={current?.issue} blocked={trial.busy} busy={busy} run={run} stop={stop} label="Dein JavaScript" button="Tests ausführen"
        reset="Dein JavaScript durch den Ausgangscode ersetzen? Deine Nachricht bleibt erhalten."
        write={value=>set(s=>updateJs(s,task,draft,{source:value}))}/>
      <div className="stack js-options">
        {trial.panel}
        <details><summary>Hinweis zum Fehler</summary>
          <p>{task.hint}</p>
          <details><summary>Eine mögliche Lösung</summary>
            <pre tabIndex={0}><code>{task.solution}</code></pre><p>{task.why}</p>
          </details>
        </details>
        <details><summary>Was kann das Labor?</summary>
          <p>Schreibe eine synchrone Funktion namens <code>{task.entry}</code> mit einem Argument. Gib einen einfachen JSON-Wert oder eine flache Liste solcher Werte zurück. Mit <code>console.log</code> kannst du Zwischenschritte in den Testfällen anzeigen.</p>
          <p>QuickJS führt den Code erst auf deinen Befehl im Browser aus. Ohne Netzwerkzugriff, Dateien, DOM oder externe Bibliotheken. Für jede Eingabe gelten Zeit- und Speichergrenzen. Verwende nur Übungsdaten.</p>
        </details>
      </div>
      {localTutor&&<a href={'#tutor/code/'+lesson.id+'/js-'+task.id} className="text-button"><MessagesSquare/>JavaScript mit KI besprechen</a>}
    </section>
    <Cases task={task} attempt={current?.runs.length?current:undefined} copy={trial.copy}/>
    <JsReview task={task} passed={passed} next={next}/>
    <a className="text-button js-lesson" href={'#lesson/'+lesson.id}><BookOpen/>Zur Lektion „{lesson.title}“</a>
  </div>
}

export default function JsLab({exercise}:{exercise?:string}){
  const {state,now}=useStudy()
  const done=jsTasks.filter(t=>state.javascript?.[t.id]?.day===localDay(now))
  const [task]=useState(()=>jsTasks.find(t=>t.id===exercise)??jsTasks.find(t=>!done.includes(t))??jsTasks[0])
  const index=jsTasks.indexOf(task)
  const next='#js/'+jsTasks[(index+1)%jsTasks.length].id
  const azure=jsLessons[task.id].startsWith('azure')
  return <main className="stack js-lab">
    <div className="row wrap between">
      <a className="text-button" href={azure?'#courses/azure':'#courses/code'}><ChevronLeft/>{azure?'Azure AZ-400':'Programmieren'}</a>
      <span className="muted">Heute {done.length} von {jsTasks.length} gelöst</span>
    </div>
    <div className="row between wrap js-header">
      <h1 className="row"><Code2/>JavaScript-Labor</h1>
      <OutsideCourse><div className="row js-nav">
        <select aria-label="JavaScript-Aufgabe" value={task.id} onChange={e=>{location.hash='js/'+e.target.value}}>
          {jsTasks.map((item,i)=><option value={item.id} key={item.id}>{i+1}. {item.title}{done.includes(item)?' (gelöst)':''}</option>)}
        </select>
        <a className="icon" href={next} aria-label="Weiter zur nächsten Aufgabe" title="Weiter zur nächsten Aufgabe"><ArrowRight/></a>
      </div></OutsideCourse>
    </div>
    <p>Teste die Funktion, behebe den Fehler und erkläre die Änderung auf Deutsch.</p>
    <Workspace key={task.id} task={task} next={next}/>
  </main>
}
