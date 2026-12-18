import { useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, CircleCheck, CircleX, ExternalLink, Play, RotateCcw } from 'lucide-react'
import { challenges, createPipelineTracker, evaluate, type Challenge, type Option } from './pipelineLogic'
import { record } from './learning'
import { useStudy } from './store'
import './pipelines.css'

const tracker = createPipelineTracker(() => window.sessionStorage)

function Controls({ task, selected, toggle }: {
  task: Challenge
  selected: Option[]
  toggle: (key: Option) => void
}) {
  return <div className="pipe-editor">
    <div className="stack">
      {task.inputs.map(group => <fieldset key={group.label}>
        <legend>{group.label}</legend>
        {group.options.map(([key, text]) => <label className="row checkbox" key={key}>
          <input type="checkbox" checked={selected.includes(key)} onChange={() => toggle(key)}/>
          {text}
        </label>)}
      </fieldset>)}
      <details>
        <summary>Hinweis</summary>
        <p>{task.hint}</p>
      </details>
    </div>
    <div className="pipe-preview">
      <h3>YAML-Vorschau</h3>
      <pre role="region" tabIndex={0} aria-label="YAML-Vorschau"><code>{task.yaml(selected)}</code></pre>
    </div>
  </div>
}

type Results = ReturnType<typeof evaluate>

function Matrix({ results, tested }: { results: Results; tested: boolean }) {
  return <ul className="pipe-matrix">
    {results.map(r => <li key={r.label}>
      <div className="pipe-case">
        <strong>{r.label}</strong>
        <span>Erwartet <b>{r.expected}</b></span>
        {tested && <span className={'row ' + (r.passed ? 'pipe-pass' : 'pipe-fail')}>
          {r.passed ? <CircleCheck size={18}/> : <CircleX size={18}/>}
          <span>{r.passed ? 'Passt' : 'Abweichung'} <b>{r.actual}</b></span>
        </span>}
      </div>
      {tested && (r.passed
        ? <details><summary>Warum?</summary><p>{r.reason}</p></details>
        : <p>{r.reason}</p>)}
    </li>)}
  </ul>
}

export function Pipelines({exercise}:{exercise?:string}) {
  const { set } = useStudy()
  const [index, choose] = useState(()=>Math.max(0,challenges.findIndex(c=>c.id===exercise)))
  const [selections, edit] = useState(() => challenges.map(c => c.initial))
  const [tested, show] = useState(false)
  const [earned, award] = useState(false)
  const task = challenges[index]
  const selected = selections[index]
  const results = evaluate(task, selected)
  const right = results.filter(r => r.passed).length
  const solved = tested && right === results.length
  const title = useRef<HTMLHeadingElement>(null)
  const summary = useRef<HTMLHeadingElement>(null)

  function switchTask(i: number) {
    choose(i)
    history.replaceState(history.state,'','#pipelines/'+challenges[i].id)
    show(false)
    requestAnimationFrame(() => title.current?.focus())
  }
  function update(options: Option[]) {
    edit(old => old.map((values, i) => i === index ? options : values))
    show(false)
  }
  function test() {
    const first = tracker.attempt(task.id, results)
    if (first) {
      const now = new Date()
      set(state => record(state, now))
    }
    award(first)
    show(true)
    requestAnimationFrame(() => summary.current?.focus())
  }

  return <main className="narrow stack pipeline-lab">
    <a className="text-button" href="#courses/azure"><ChevronLeft/>Azure AZ-400</a>
    <h1>Pipeline-Labor</h1>
    <a className="text-button" href="#yaml">YAML selbst schreiben und testen<ArrowRight/></a>
    <p>Ändere die Einstellungen, lies die YAML-Vorschau und prüfe deine Lösung. Alle Testfälle laufen als Simulation im Browser. Pro Aufgabe zählt der erste Erfolg in diesem Tab als eine Übung.</p>
    <nav className="steps" aria-label="Aufgaben im Pipeline-Labor">
      {challenges.map((c, i) => {
        const done = tracker.credited(c.id)
        return <button key={c.id} aria-current={index === i ? 'step' : undefined}
          className={done ? 'done' : ''} onClick={() => switchTask(i)}>
          {done && <Check aria-label="Gelöst"/>}{i + 1}. {c.short}
        </button>
      })}
    </nav>
    <section className="panel stack">
      <h2 tabIndex={-1} ref={title}>{task.title}</h2>
      <p className="task">{task.task}</p>
      <Controls task={task} selected={selected} toggle={key =>
        update(selected.includes(key) ? selected.filter(v => v !== key) : [...selected, key])}/>
      <div className="row wrap">
        <button className="primary" onClick={test}><Play/>Testfälle prüfen</button>
        <button className="secondary" onClick={() => update(task.initial)}><RotateCcw/>Zurücksetzen</button>
      </div>
      <small>{task.scope}</small>
    </section>
    <section className="panel stack">
      <h2 tabIndex={-1} ref={summary}>{tested ? right + ' von ' + results.length + ' Testfällen bestanden' : 'Erwartete Ergebnisse'}</h2>
      {tested && (solved ?
        <div className="feedback good stack" key={task.id}>
          <h3 className="row"><CircleCheck/>{earned ? 'Für dein Tagesziel gewertet' : 'Erneut gelöst'}</h3>
          <p>{task.speak}</p>
          <details><summary>Beispiel für die Übergabe</summary><p>{task.model}</p></details>
          {index < challenges.length - 1
            ? <button className="primary" onClick={() => switchTask(index + 1)}>Nächste Aufgabe <ArrowRight/></button>
            : <a className="primary" href="#courses/azure">Zu den Lektionen <ArrowRight/></a>}
        </div> :
        <button className="text-button" onClick={() => title.current?.focus()}><ChevronLeft/>Einstellungen anpassen</button>)}
      <Matrix results={results} tested={tested}/>
      <div className="row between wrap">
        <a className="text-button" href={'#lesson/' + task.lesson}>Passende Lektion <ArrowRight/></a>
        <a className="text-button" href={task.source} target="_blank" rel="noreferrer">Microsoft Learn <ExternalLink/></a>
      </div>
    </section>
  </main>
}
