import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ArrowDown, ArrowRight, BookOpen, Check, Circle, CornerDownLeft, Lightbulb, RotateCcw, Terminal, Undo2 } from 'lucide-react'
import { runGit } from './gitEngine'
import { gitLimits, type GitDraft, type GitScenario, type Repo } from './gitTypes'

const actions=[
  ['add','Datei vormerken','git add','Kopiere den aktuellen Stand der Datei in den Index.','file'],
  ['unstage','Vormerkung aufheben','git restore --staged','Setze die Datei im Index auf den letzten Commit zurück. Die Arbeitskopie bleibt erhalten.','file'],
  ['commit','Commit erstellen','git commit -m','Speichere genau die vorgemerkten Änderungen mit einer kurzen deutschen Nachricht.','message'],
  ['create','Branch anlegen','git switch -c','Lege am aktuellen Commit einen neuen Branch an und wechsle dorthin.','name'],
  ['switch','Branch wechseln','git switch','Wechsle zu einem vorhandenen Branch.','branch'],
  ['merge','Branch integrieren','git merge','Übernimm den anderen Branch in den aktuellen. Bei getrennter Entwicklung entsteht ein Merge-Commit.','branch'],
  ['forward','Nur Fast-Forward','git merge --ff-only','Versetze die Branch-Spitze, wenn das ohne Merge-Commit geht.','branch'],
  ['merge-commit','Merge-Commit anlegen','git merge --no-ff','Erzeuge beim Zusammenführen auch dann einen Merge-Commit, wenn ein Fast-Forward möglich wäre.','branch'],
  ['revert','Änderung zurücknehmen','git revert','Erzeuge einen neuen Commit, der die Änderung des gewählten Commits umkehrt.','id'],
  ['pick','Einzelnen Commit übernehmen','git cherry-pick','Wende die Änderung dieses Commits auf dem aktuellen Branch an.','id'],
] as const
const queries=['git status','git diff','git diff --staged','git branch','git log --oneline --all']

function CommandBuilder({repo,insert}:{repo:Repo;insert:(command:string)=>void}){
  const [action,choose]=useState<string>('add')
  const [value,setValue]=useState('')
  const [, ,prefix,tip,kind]=actions.find(a=>a[0]===action)!
  const choices=kind==='file'?Object.keys(repo.work):
    kind==='branch'?Object.keys(repo.branches).filter(name=>name!==repo.branch):
    kind==='id'?repo.commits.filter(c=>c.parents.length===1).map(c=>c.id):null
  const label=kind==='file'?'Datei':kind==='branch'?'Anderer Branch':kind==='id'?'Commit':kind==='name'?'Neuer Branch':'Commit-Nachricht'
  const selected=choices&&!choices.includes(value)?choices[0]??'':value
  const command=prefix+' '+(kind==='message'?'"'+selected.trim()+'"':selected.trim())
  return <details className="git-builder">
    <summary>Befehl zusammenstellen</summary>
    <div className="stack">
      <label>Aktion<select value={action} onChange={event=>{choose(event.target.value);setValue('')}}>
        {actions.map(([key,title])=><option key={key} value={key}>{title}</option>)}
      </select></label>
      <p>{tip}</p>
      {choices&&!choices.length?<p className="muted">{kind==='id'?'Es gibt hier noch keinen passenden Commit.':'Es gibt noch keinen anderen Branch.'}</p>:
        <label>{label}{choices?<select value={selected} onChange={event=>setValue(event.target.value)}>
          {choices.map(option=><option key={option} value={option}>{option}</option>)}
        </select>:<input value={selected} onChange={event=>setValue(event.target.value)}
          maxLength={kind==='name'?64:100} autoComplete="off" autoCapitalize="off" placeholder={kind==='name'?'z. B. fix-42':'z. B. Prüfe leere Eingaben'}/>}</label>}
      <code className="git-preview">{command}</code>
      <button className="secondary" disabled={!selected.trim()||command.length>gitLimits.command}
        onClick={()=>insert(command)}>In die Eingabe übernehmen<ArrowRight/></button>
    </div>
  </details>
}

type Line={command:string;output:string;ok:boolean}
type Props={
  task:GitScenario
  draft:GitDraft
  repo:Repo
  valid:boolean
  replace:(commands:string[])=>void
  proceed:()=>void
  inspect:()=>void
  entry:RefObject<HTMLInputElement|HTMLButtonElement|null>
}

export function GitConsole({task,draft,repo,valid,replace,proceed,inspect,entry}:Props){
  const [text,change]=useState('')
  const [last,update]=useState<Line>()
  const [recent,remember]=useState<string[]>(draft.commands)
  const [position,recall]=useState(-1)
  const [pending,hold]=useState('')
  const input=useRef<HTMLInputElement>(null)
  const expected=useRef(draft.commands)
  const commands=draft.commands
  const goals=task.check(repo)
  const passed=goals.filter(g=>g.pass).length
  const solved=valid&&passed===goals.length

  const resetButton=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    entry.current=valid?input.current:resetButton.current
  },[entry,valid])

  useLayoutEffect(()=>{
    // Storage events deserialize even unchanged arrays. Keep transient history
    // unless the simulation itself changed under a pending command.
    const previous=expected.current
    if(previous.length===commands.length&&commands.every((value,i)=>value===previous[i]))return
    expected.current=commands
    remember(commands)
    recall(-1)
    hold('')
    change('')
    update({command:'',ok:false,output:'Die Simulation wurde in einem anderen Tab geändert. Prüfe den Stand vor dem nächsten Befehl.'})
  },[commands])

  function fill(command:string){
    change(command)
    recall(-1)
    input.current?.focus()
  }

  function store(next:string[]){
    expected.current=next
    replace(next)
  }

  function submit(){
    const command=text.trim()
    if(!command||!valid)return
    remember(list=>[...list,command].slice(-30))
    recall(-1)
    const result=runGit(repo,command)
    if(result.ok&&result.repo!==repo){
      if(commands.length>=gitLimits.steps){
        update({command,ok:false,output:'Alle 16 Schritte sind belegt. Gehe einen Schritt zurück oder beginne neu.'})
        return
      }
      store([...commands,command])
    }
    update({command,ok:result.ok,output:result.output})
    if(result.ok)change('')
    input.current?.focus()
  }

  function undo(){
    if(!commands.length)return
    store(commands.slice(0,-1))
    update({command:commands.at(-1)!,ok:true,output:'Letzten Schritt der Simulation zurückgenommen.'})
    fill(commands.at(-1)!)
  }
  function reset(){
    if(!confirm('Diese Simulation von vorn beginnen? Deine Teamnachricht und bereits gezählte Übungen bleiben erhalten.'))return
    store([])
    remember([])
    update(undefined)
    fill('')
  }
  return <section className="panel stack git-console" aria-label="Git üben">
    <div className="row between wrap">
      <h2 className="row"><Terminal size={22}/>Arbeitsauftrag</h2>
      <span className="badge">{passed} von {goals.length} Zielen</span>
    </div>
    <ul className="git-goals">
      {goals.map(goal=><li key={goal.label} className={goal.pass?'passed':''}>
        {goal.pass?<Check size={18} role="img" aria-label="Erfüllt"/>:<Circle size={16} role="img" aria-label="Offen"/>}
        <span>{goal.label}</span>
      </li>)}
    </ul>
    {!valid&&<p className="warning" role="alert">Dieser gespeicherte Verlauf lässt sich nicht mehr nachspielen. Starte die Simulation neu. Dein Text bleibt erhalten.</p>}
    <div className="git-terminal">
      <div className="row between wrap">
        <span>Branch <b>{repo.branch}</b></span><span>{commands.length} / {gitLimits.steps} Schritte</span>
      </div>
      <div role="status" aria-atomic="true">
        {last?<div className={last.ok?'':'git-problem'}>
          {last.command&&<code>$ {last.command}</code>}<pre tabIndex={0}>{last.output}</pre>
        </div>:<p>{commands.length?'Gespeicherte Schritte geladen. Prüfe den aktuellen Stand mit git status.':'Gib einen Befehl ein oder wähle unten eine Vorlage.'}</p>}
      </div>
      <form className="row" onSubmit={event=>{event.preventDefault();submit()}}>
        <span aria-hidden="true">$</span>
        <input ref={input} value={text} onChange={event=>{change(event.target.value);recall(-1)}}
          autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="Git-Befehl" disabled={!valid}
          placeholder="git status" maxLength={gitLimits.command} onKeyDown={event=>{
            if(event.key!=='ArrowUp'&&event.key!=='ArrowDown'||!recent.length)return
            event.preventDefault()
            if(position<0)hold(text)
            const next=Math.max(-1,Math.min(recent.length-1,position+(event.key==='ArrowUp'?1:-1)))
            if(next===position)return
            change(next===-1?pending:recent[recent.length-1-next])
            recall(next)
          }}/>
        <button type="submit" className="primary" aria-label="Befehl ausführen" title="Befehl ausführen" disabled={!text.trim()||!valid}><CornerDownLeft/></button>
      </form>
    </div>
    <div className="row between wrap git-undo">
      <button className="text-button" onClick={undo} disabled={!commands.length||!valid}><Undo2/>Schritt zurück</button>
      <button ref={resetButton} className="text-button" onClick={reset} disabled={!commands.length}><RotateCcw/>Neu starten</button>
    </div>
    {solved&&<div className="stack git-success">
      <strong>Alle Ziele erfüllt</strong><p>{task.why}</p>
      <button className="primary" onClick={proceed}>Auf Deutsch erklären<ArrowRight/></button>
    </div>}
    <button className="text-button git-jump" onClick={inspect}>Verlauf und Dateien ansehen<ArrowDown/></button>
    {valid&&<>
      <div className="git-queries row wrap" role="group" aria-label="Abfragen einsetzen">
        {queries.map(query=><button key={query} onClick={()=>fill(query)}><code>{query}</code></button>)}
      </div>
      <CommandBuilder repo={repo} insert={fill}/>
    </>}
    {!!commands.length&&<details>
      <summary>Deine Änderungen ({commands.length})</summary>
      <ol className="git-lines">{commands.map((line,i)=><li key={i}><code>{line}</code></li>)}</ol>
    </details>}
    <details>
      <summary>Hinweis und Lösungsweg</summary>
      <p className="row git-tip"><Lightbulb size={19}/>{task.hint}</p>
      <details>
        <summary>Beispiellösung anzeigen</summary>
        <p>Diese Befehle gelten für die Ausgangslage. Du kannst sie zum Üben einzeln in die Eingabe übernehmen.</p>
        <ol className="git-lines">{task.solution.map((line,i)=><li key={i}>
          <button onClick={()=>fill(line)} disabled={!valid} title="Befehl einsetzen"><code>{line}</code></button>
        </li>)}</ol>
      </details>
    </details>
    <details>
      <summary>Grenzen der Simulation</summary>
      <p>Du arbeitest nur mit den gezeigten Dateien. Jede steht für eine Zeile. Für Merge, Revert und Cherry-Pick brauchst du einen sauberen Stand. Konflikte werden erklärt. Eine manuelle Auflösung und entfernte Repositories sind hier nicht vorgesehen.</p>
      <p>„Schritt zurück“ gilt nur für die Simulation. Du kannst bis zu {gitLimits.steps} Änderungen vornehmen. Abfragen zählen nicht.</p>
      <a href={task.source} target="_blank" rel="noreferrer" className="text-button"><BookOpen/>Git-Dokumentation öffnen</a>
    </details>
  </section>
}
