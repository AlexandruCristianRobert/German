import { CourseNext, OutsideCourse } from './CourseNext'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, ChevronLeft, CircleCheck, CircleX, ExternalLink, MessagesSquare, RotateCcw, Undo2 } from 'lucide-react'
import { findLesson } from './content'
import { yamlTasks } from './content/yaml'
import { GermanKeys } from './GermanKeys'
import { runLab } from './labRunner'
import { localDay } from './learning'
import { useStudy } from './store'
import { localTutor } from './ui'
import { YamlEditor } from './YamlEditor'
import { YamlTrial } from './YamlTrial'
import { creditPipeline, saveExplanation, savePipeline, scramble } from './yamlWork'
import { expectations } from './yamlSimulation'
import { answerLimit, type Config, type Evidence, type YamlTask } from './yamlTypes'
import type { YamlResult, YamlJob } from './yamlWorker'
import './yaml.css'

const labels=['Branches','Pfade','Pushes','Parallel','Abfolge','Diagnose']

function Help({task}:{task:YamlTask}){
  return <>
    <details>
      <summary>Welche YAML-Felder kann ich bearbeiten?</summary>
      {task.kind==='trigger'?<>
        <p>Wir prüfen Pushes auf bestehende Branches in Azure Repos. Ändere nur <code>trigger</code>. Du kannst <code>none</code>, eine Branchliste oder Filter für <code>branches</code> und <code>paths</code> eintragen.</p>
        <pre tabIndex={0}><code>{'trigger:\n  branches:\n    include: [main, team/*]\n  paths:\n    exclude: [handbuch/**]'}</code></pre>
        <p>Erlaubt sind Namen, einfache Präfixe wie <code>team/*</code> und <code>'*'</code> für alle Branches. Bei Pfaden nimm eine Datei mit Endung oder ein Verzeichnis wie <code>src/**</code>. Ohne <code>include</code> ist zunächst alles enthalten. Wiedereinschlüsse unter ausgeschlossenen Pfaden sind hier ausgenommen.</p>
      </>:<>
        <p>Alle Jobs teilen sich einen Pool mit genug freien Agenten. Ohne <code>dependsOn</code> dürfen sie parallel starten. Gib einen Namen oder eine Liste an. Die Reihenfolge in der Datei spielt für den Start keine Rolle.</p>
        <pre tabIndex={0}><code>{'- job: Bericht\n  dependsOn: [Analyse, Tests]\n  condition: succeeded()\n  steps:\n  - script: ./bericht.sh'}</code></pre>
        <p>Der Standard <code>succeeded()</code> erfordert erfolgreiche Abhängigkeiten. <code>failed()</code> verlangt einen Fehler, <code>always()</code> lässt den Job unabhängig vom Ergebnis starten. Auch indirekte Abhängigkeiten zählen. Abbrüche kommen hier nicht vor.</p>
      </>}
      <p>Behalte die vorgegebenen Skripte und Jobnamen bei. Nutze feste Werte ohne Variablen, Vorlagen und YAML-Anker. Die Werkstatt simuliert einen Ausschnitt von Azure DevOps Services.</p>
      <a className="text-button" href={task.source} target="_blank" rel="noreferrer">Microsoft Learn<ExternalLink/></a>
    </details>
    <details>
      <summary>Hinweis zur Aufgabe</summary>
      <p>{task.hint}</p>
      <details>
        <summary>Musterlösung ansehen</summary>
        <pre tabIndex={0}><code>{task.solution}</code></pre>
        <p>{task.why}</p>
      </details>
    </details>
  </>
}

function ReviewLink({task}:{task:YamlTask}){
  return localTutor?<a className="text-button" href={'#tutor/azure/'+task.lesson+'/'+task.id}>
    <MessagesSquare/>YAML mit KI besprechen
  </a>:null
}

function FreeResponse({task}:{task:YamlTask}){
  const {set,state}=useStudy()
  const editor=useRef<HTMLTextAreaElement>(null)
  const comment=state.yaml?.[task.id]?.comment??''
  return <div className="stack">
    <h3>Jetzt in eigenen Worten</h3>
    <p>{task.german.followUp}</p>
    <textarea lang="de" aria-label="Eigene Erklärung" value={comment} ref={editor} rows={3}
      maxLength={answerLimit} onChange={e=>set(s=>saveExplanation(s,task,e.target.value))}/>
    <GermanKeys editor={editor} change={t=>set(s=>saveExplanation(s,task,t))}/>
    <small>Freiwillig. Dein Text bleibt in diesem Browser.</small>
    <details><summary>Mit einer Beispielantwort vergleichen</summary><p>{task.german.model}</p></details>
  </div>
}

function TeamNote({task,source}:{task:YamlTask;source:string}){
  const {set,state}=useStudy()
  const {german:g}=task
  const [tiles]=useState(()=>scramble(g.parts))
  const [order,choose]=useState<number[]>([])
  const [checked,check]=useState(false)
  const summary=useRef<HTMLHeadingElement>(null)
  const mismatch=order.findIndex((id,i)=>id!==i)
  const complete=checked&&mismatch===-1
  function edit(value:number[]){choose(value);check(false)}
  function test(){
    check(true)
    if(mismatch<0)set(s=>creditPipeline(s,task,source,order))
    requestAnimationFrame(()=>summary.current?.focus())
  }
  return <section className="panel stack yaml-language">
    <h2 tabIndex={-1}>Erkläre die Änderung im Team</h2>
    <p>{task.why}</p>
    <p>{g.prompt}</p>
    <div className="yaml-answer" aria-live="polite">
      {order.length?order.map(i=>g.parts[i]).join(' '):'Wähle die Satzteile der Reihe nach.'}
    </div>
    {!complete&&<>
      <div role="group" aria-label="Satzteile für den Kommentar" className="row wrap yaml-parts">
        {tiles.map(i=><button className="secondary" disabled={order.includes(i)} key={i} onClick={()=>edit([...order,i])}>{g.parts[i]}</button>)}
      </div>
      <div className="row wrap">
        <button className="text-button" disabled={!order.length} onClick={()=>edit(order.slice(0,-1))}><Undo2/>Zurück</button>
        <button className="text-button" disabled={!order.length} onClick={()=>edit([])}><RotateCcw/>Neu ordnen</button>
      </div>
      {checked&&<div className="warning" role="status">
        <h3 ref={summary} tabIndex={-1}>Prüfe Teil {mismatch+1}.</h3>
        <p>{g.why}</p>
        <button className="text-button" onClick={()=>edit(order.slice(0,mismatch))}>Ab hier korrigieren</button>
        <details><summary>Beispielsatz zeigen</summary>{g.parts.join(' ')}</details>
      </div>}
      <button className="primary" disabled={order.length!==tiles.length} onClick={test}>Kommentar prüfen</button>
    </>}
    {complete&&<>
      <div className="feedback good" role="status">
        <h3 ref={summary} tabIndex={-1}>Pipeline und Kommentar geschafft!</h3>
        <p>{g.why}</p>
      </div>
    </>}
    {(complete||state.yaml?.[task.id]?.comment!==undefined)&&<FreeResponse task={task}/>}
  </section>
}

function Matrix({task,cases,config}:{task:YamlTask;cases?:Evidence[];config?:Config}){
  const heading=useRef<HTMLHeadingElement>(null)
  const score=cases?.filter(c=>c.pass).length
  const solved=cases&&score===cases.length
  useEffect(()=>{
    if(cases)heading.current?.focus()
  },[cases])
  return <section className="panel stack yaml-cases">
    <h2 tabIndex={-1} ref={heading} aria-live="polite">{cases?score+' von '+cases.length+' Tests bestanden':'Erwartete Ergebnisse'}</h2>
    {solved&&<div className="feedback good stack">
      <strong>Alle Testfälle erfüllt.</strong>
      <button className="text-button" onClick={()=>document.querySelector<HTMLElement>('.yaml-language h2')?.focus()}>Zum Kommentar<ArrowRight/></button>
    </div>}
    {!cases&&<small>Die Simulation vergleicht deine Pipeline mit diesen Fällen.</small>}
    {config&&<YamlTrial task={task} config={config}/>}
    {cases&&!solved&&<button className="text-button" onClick={()=>document.getElementById('yaml-source')?.focus()}>Zur Pipeline<ArrowRight/></button>}
    {expectations(task).map(({label,expected},i)=>{
      const result=cases?.[i]
      return result?<details open={!result.pass} key={i}>
        <summary><span className={result.pass?'yaml-pass':'yaml-error'}>
          {result.pass?<CircleCheck/>:<CircleX/>}{result.pass?'Bestanden':'Abweichung'}
        </span> · {label}</summary>
        <p>Erwartet <strong>{expected}</strong> · Dein Ergebnis <strong>{result.actual}</strong></p>
        <p>{result.reason}</p>
      </details>:<div key={i} className="yaml-expected">
        <p>{label}</p><strong>{expected}</strong>
      </div>
    })}
    {cases&&!solved&&<button className="text-button" onClick={()=>document.getElementById('yaml-source')?.focus()}>Zur Pipeline<ArrowRight/></button>}
  </section>
}

function Workspace({task}:{task:YamlTask}){
  const {state,set}=useStudy()
  const source=state.yaml?.[task.id]?.source??task.starter
  const [busy,wait]=useState(false)
  const [attempt,report]=useState<{source:string;outcome:YamlResult}>()
  const request=useRef<AbortController|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])
  const outcome=attempt?.source===source?attempt.outcome:undefined
  const results=outcome&&'cases' in outcome?outcome.cases:undefined
  const issue=outcome&&'issue' in outcome?outcome.issue:undefined
  function write(text:string){
    report(undefined)
    set(s=>savePipeline(s,task,text))
  }
  async function run(){
    if(busy||!source.trim())return
    const control=request.current=new AbortController()
    wait(true)
    const job:YamlJob={task,source}
    const failure='Die Prüfung konnte nicht starten. Lade die Seite bei bestehender Internetverbindung erneut.'
    try{
      const data=await runLab<YamlResult>(()=>new Worker(new URL('./yamlWorker.ts',import.meta.url),{type:'module'}),
        job,control.signal,failure,'Die Prüfung dauert zu lange. Vereinfache deine YAML-Struktur.')
      if(!control.signal.aborted)report({source,outcome:data})
    }catch(error){
      if(!control.signal.aborted)report({source,outcome:{issue:{message:error instanceof Error?error.message:failure}}})
    }finally{if(!control.signal.aborted)wait(false)}
  }
  return <div className="yaml-grid">
    <section className="panel stack yaml-main">
      <div className="row wrap between">
        <h2>{task.title}</h2><span className="badge">{task.kind==='trigger'?'Trigger':'Jobs'}</span>
      </div>
      <p>{task.mission}</p>
      <YamlEditor source={source} starter={task.starter} issue={issue} busy={busy} run={run} write={write}/>
      <Help task={task}/>
    </section>
    <Matrix task={task} cases={results} config={outcome&&'config' in outcome?outcome.config:undefined}/>
    {results?.every(c=>c.pass)?<TeamNote task={task} source={source}/>:
      state.yaml?.[task.id]?.comment!==undefined&&<section className="panel stack yaml-language">
        <h2>Dein gespeicherter Kommentar</h2><FreeResponse task={task}/>
      </section>}
    <div className="row between wrap yaml-links">
      <a className="text-button" href={'#lesson/'+task.lesson+'/lab'}><BookOpen/>Zur Lektion „{findLesson(task.lesson)!.title}“</a>
      <ReviewLink task={task}/>
    </div>
  </div>
}

export default function YamlLab({exercise}:{exercise?:string}){
  const {state,now}=useStudy()
  const done=yamlTasks.filter(item=>state.yaml?.[item.id]?.day===localDay(now))
  const [item]=useState(()=>yamlTasks.find(t=>t.id===exercise)??yamlTasks.find(t=>!done.includes(t))??yamlTasks[0])
  const index=yamlTasks.indexOf(item)
  useEffect(()=>{
    if(exercise!==item.id&&location.hash.split('/')[0]==='#yaml')history.replaceState(null,'','#yaml/'+item.id)
  },[exercise,item.id])
  return <main className="stack yaml-lab">
    <a className="text-button" href="#pipelines"><ChevronLeft/>Pipeline-Labor</a>
    <div className="row wrap between">
      <h1>YAML-Werkstatt</h1><span className="badge">Heute {done.length} von {yamlTasks.length} gelöst</span>
    </div>
    <p>Repariere die Pipeline und erkläre die Änderung auf Deutsch. Die Simulation läuft im Browser, ohne Skripte zu starten. Jede Aufgabe zählt einmal täglich.</p>
    <OutsideCourse><nav className="tabs row wrap" aria-label="YAML-Aufgaben">
      {yamlTasks.map((task,i)=><a href={'#yaml/'+task.id} key={task.id} aria-current={task===item?'step':undefined}>
        {done.includes(task)&&<Check aria-label="Gelöst"/>}{i+1}. {labels[i]}
      </a>)}
    </nav></OutsideCourse>
    <Workspace task={item}/>
    <CourseNext><a className="secondary" href={'#yaml/'+yamlTasks[(index+1)%yamlTasks.length].id}>Nächste Aufgabe<ArrowRight/></a></CourseNext>
  </main>
}
