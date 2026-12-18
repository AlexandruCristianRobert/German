import { CourseNext, OutsideCourse } from './CourseNext'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, BookOpen, CheckCircle2, ChevronLeft, CircleX, Database, MessagesSquare, Play, RotateCcw } from 'lucide-react'
import { sqlExercises, type SqlExercise } from './content/sql'
import { findLesson } from './content'
import { accepted, creditSql, localDay, saveQuery, sqlLimit } from './learning'
import { useStudy } from './store'
import { localTutor } from './ui'
import { GermanKeys } from './GermanKeys'
import type { SqlRun, SqlTable } from './sqlEngine'
import { execute } from './sqlRunner'
import './sql.css'

function Table({label,data,context}:{label:string;data:SqlTable;context?:string}){
  return <div className="sql-scroll" role="region" aria-label={context?label+' · '+context:label} tabIndex={0}>
    <table>
      <caption>{label}</caption>
      <thead><tr>{data.columns.map((col,i)=><th key={i} scope="col">{col||'Spalte '+(i+1)}</th>)}</tr></thead>
      <tbody>{data.rows.length===0?<tr><td colSpan={data.columns.length}>Keine Zeilen</td></tr>:
        data.rows.map((row,i)=><tr key={i}>{row.map((v,j)=>
          <td key={j}>{v===null?<em>NULL</em>:typeof v==='string'?"'"+v.replaceAll("'","''")+"'":v}</td>)}</tr>)}
      </tbody>
    </table>
  </div>
}

function Sample({item}:{item:SqlExercise}){
  const [expanded]=useState(()=>matchMedia('(min-width:901px)').matches)
  const [tables,show]=useState<SqlRun['tables']>()
  const [failed,fail]=useState(false)
  useEffect(()=>{
    // Show authored examples only. Never run a draft or an imported query on load.
    const request=new AbortController()
    execute({item,query:item.starter},request.signal).then(result=>show(result.tables))
      .catch(()=>{if(!request.signal.aborted)fail(true)})
    return ()=>request.abort()
  },[item])
  return <details className="panel sql-data" open={expanded}>
    <summary><Database size={22}/> Beispieldaten und Schema</summary>
    <div className="stack">
    <p className="muted">{item.datasets[0].label}</p>
    {tables?tables.map(t=><Table key={t.name} label={t.name} data={t.data}/>):
      failed?<p role="alert">Vorschau nicht verfügbar. Im Schema findest du die Spalten.</p>:<small>Tabellen werden geladen …</small>}
    <details><summary>Schema und Testdaten</summary>
      <pre tabIndex={0}><code>{item.schema}</code></pre>
      {item.datasets.map(d=><div key={d.label}><h3>{d.label}</h3><pre tabIndex={0}><code>{d.insert}</code></pre></div>)}
    </details>
    </div>
  </details>
}

function Explain({item,query}:{item:SqlExercise;query:string}){
  const {set}=useStudy()
  const [before,after]=item.german.sentence.split('___')
  const [text,change]=useState('')
  const [checked,mark]=useState<boolean|null>(null)
  const editor=useRef<HTMLInputElement>(null)
  function edit(value:string){change(value);mark(null)}
  return <form className="panel stack" onSubmit={event=>{
    event.preventDefault()
    if(checked||!text.trim())return
    const right=accepted(text,item.german.answers)
    mark(right)
    if(right)set(s=>creditSql(s,item.id,query))
    else editor.current?.focus()
  }}>
    <h2>Erkläre die Lösung auf Deutsch</h2>
    <p>{item.why}</p>
    <p id="language-goal">{item.german.hint}</p>
    <span id="gap" hidden>{before} Lücke {after}</span>
    <p className="sentence soft">{before}<input value={text} ref={editor} onChange={e=>edit(e.target.value)}
      autoComplete="off" disabled={!!checked} aria-label="Deutsche Formulierung ergänzen" aria-describedby="language-goal gap" spellCheck={false}/>{after}</p>
    {!checked&&<GermanKeys editor={editor} change={edit}/>}
    {checked===false&&<p role="status" className="warning">Gesucht ist hier eine andere Formulierung. Versuche es noch einmal.</p>}
    {!checked&&<>
      <details><summary>Beispiellösung</summary>{before}<strong>{item.german.answers[0]}</strong>{after}</details>
      <button className="primary" disabled={!text.trim()}>Formulierung prüfen</button></>}
    {checked&&<div className="feedback good" role="status"><h3>Abfrage und Erklärung geschafft!</h3><p>{item.german.why}</p></div>}
    {checked&&<CourseNext/>}
  </form>
}

function difference(actual:SqlTable,expected:SqlTable){
  if(actual.columns.length!==expected.columns.length)return 'Prüfe die Anzahl der ausgewählten Spalten.'
  const header=(name:string)=>name.normalize('NFC').toLocaleLowerCase('de')
  const col=expected.columns.findIndex((name,i)=>header(name)!==header(actual.columns[i]))
  if(col!==-1)return 'Spalte '+(col+1)+' soll „'+expected.columns[col]+'“ heißen. Prüfe Reihenfolge und Alias (AS).'
  if(actual.rows.length!==expected.rows.length)return 'Erwartete Zeilenzahl: '+expected.rows.length+'. Deine Abfrage liefert '+actual.rows.length+'.'
  for(const [i,row] of expected.rows.entries()){
    const j=row.findIndex((value,k)=>value!==actual.rows[i][k])
    if(j!==-1){
      const position='Zeile '+(i+1)+', Spalte „'+expected.columns[j]+'“'
      const value=actual.rows[i][j]
      if(value===null||row[j]===null)return position+' – prüfe den Umgang mit NULL.'
      return position+(typeof value!==typeof row[j]?' – prüfe den Datentyp. Text steht in einfachen Anführungszeichen.':' – prüfe den Wert und die Sortierung.')
    }
  }
}

function Tests({run}:{run:SqlRun}){
  const passed=run.cases.filter(c=>c.ok).length
  return <section className="panel stack sql-tests">
    <h2 aria-live="polite">{passed} von {run.cases.length} Tests bestanden</h2>
    {run.cases.map(({label,expected,actual,ok},i)=><details key={i} open={!ok}>
      <summary><span className={ok?'sql-ok':'sql-miss'}>{ok?<CheckCircle2 size={19}/>:<CircleX size={19}/>}
        {ok?'Bestanden':'Abweichung'}</span> · {label}</summary>
      {!ok&&<p className="sql-difference">{difference(actual,expected)}</p>}
      <div className="sql-comparison">
        <Table label="Dein Ergebnis" context={label} data={actual}/>
        {!ok&&<Table label="Erwartet" context={label} data={expected}/>}
      </div>
    </details>)}
  </section>
}

function Editor({item}:{item:SqlExercise}){
  const {state,set}=useStudy()
  const query=state.sql?.[item.id]?.query??item.starter
  const editor=useRef<HTMLTextAreaElement>(null)
  const [busy,wait]=useState(false)
  const [attempt,report]=useState<{query:string;run?:SqlRun;error?:string}>()
  const request=useRef<AbortController|null>(null)
  const lesson=findLesson(item.lesson)!
  useEffect(()=>()=>request.current?.abort(),[])
  const outcome=attempt?.query===query?attempt:undefined
  const correct=outcome?.run?.cases.every(c=>c.ok)
  function write(value:string){
    report(undefined)
    set(s=>saveQuery(s,item.id,value))
  }
  async function run(){
    if(busy||!query.trim())return
    wait(true)
    report(undefined)
    const control=request.current=new AbortController()
    try{
      const data=await execute({item,query},control.signal)
      if(!control.signal.aborted)report({query,run:data})
    }catch(error){
      if(!control.signal.aborted)report({query,error:error instanceof Error?error.message:'Bitte prüfe deine Abfrage.'})
    }finally{
      if(!control.signal.aborted)wait(false)
    }
  }
  return <div className="sql-workspace">
    <Sample item={item}/>
    <div className="stack sql-main">
      <section className="panel stack">
        <div className="row between wrap"><h2>{item.title}</h2><span className="badge">{item.concept}</span></div>
        <p className="task">{item.goal}</p>
        <div>
          <div className="row wrap between sql-label">
            <label htmlFor="query"><strong>Deine SQL-Abfrage</strong></label>
            <button type="button" className="text-button" disabled={busy||query===item.starter} onClick={()=>{
              if(confirm('Die gespeicherte Abfrage durch den Ausgangscode ersetzen?')){
                write(item.starter)
                editor.current?.focus()
              }
            }}><RotateCcw/>Zurücksetzen</button>
          </div>
          <textarea id="query" value={query} ref={editor} maxLength={sqlLimit} rows={8} spellCheck={false}
            autoCapitalize="off" autoCorrect="off" readOnly={busy} onChange={e=>write(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run()}}}/>
          <small>Ein SELECT in SQLite · Dein Entwurf bleibt in diesem Browser.</small>
        </div>
        <div className="row wrap between">
          <button type="button" className="primary" onClick={run} disabled={busy||!query.trim()}><Play/>{busy?'Prüfung läuft …':'Abfrage ausführen'}</button>
          <small>Strg + Eingabe</small>
        </div>
        {outcome?.error&&<p role="alert" className="warning">{outcome.error}</p>}
        <details><summary>Hinweis zur Abfrage</summary>
          <p>{item.hint}</p>
          <details><summary>Lösung ansehen</summary><pre tabIndex={0}><code>{item.solution}</code></pre><p>{item.why}</p></details>
        </details>
        {localTutor&&<a href={'#tutor/code/'+item.lesson+'/'+item.id} className="text-button"><MessagesSquare/>Abfrage mit KI besprechen</a>}
      </section>
      {outcome?.run&&<Tests run={outcome.run}/>}
      {correct&&<Explain item={item} query={query}/>}
      <a className="text-button" href={'#lesson/'+item.lesson}><BookOpen/>Zur Lektion „{lesson.title}“</a>
    </div>
  </div>
}

export default function SqlLab({exercise}:{exercise?:string}){
  const {state,now}=useStudy()
  const done=sqlExercises.filter(item=>state.sql?.[item.id]?.day===localDay(now))
  const [item]=useState(()=>sqlExercises.find(x=>x.id===exercise)??sqlExercises.find(x=>!done.includes(x))??sqlExercises[0])
  const index=sqlExercises.indexOf(item)
  const next=sqlExercises[(index+1)%sqlExercises.length]
  return <main className="stack sql-lab">
    <a className="text-button" href="#courses/code"><ChevronLeft/>Programmieren</a>
    <div className="row wrap between"><h1>SQL-Labor</h1><strong>Heute {done.length} von {sqlExercises.length} gelöst</strong></div>
    <p>Korrigiere die Abfrage. Wenn alle Tests bestehen, ergänze den deutschen Kommentar. Jede Aufgabe zählt einmal am Tag.</p>
    <OutsideCourse><div className="row wrap sql-picker">
      <select aria-label="SQL-Aufgabe" value={item.id} onChange={e=>{location.hash='sql/'+e.target.value}}>
        {sqlExercises.map((x,i)=><option key={x.id} value={x.id}>{i+1}. {x.title}{done.includes(x)?' (gelöst)':''}</option>)}
      </select>
      <a className="secondary" href={'#sql/'+next.id}>Nächste Aufgabe<ArrowRight/></a>
    </div></OutsideCourse>
    <Editor item={item}/>
  </main>
}
