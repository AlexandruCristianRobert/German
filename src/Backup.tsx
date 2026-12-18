import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Download, FileJson, Plus, ShieldAlert, Undo2, Upload, X } from 'lucide-react'
import { useStudy } from './store'
import { decode, localDay, type State } from './learning'
import { portableProfile } from './portable'
import { supplement } from './transfer'
import './backup.css'

const fileLimit=16*1024*1024
type Preview={name:string; file:State; before:State}
type Undo={after:State; before:State}
function download(contents:string,raw=false){
  const a=document.createElement('a')
  a.download=(raw?'sprachwerk-rohdaten-':'sprachwerk-')+localDay()+(raw?'.txt':'.json')
  a.href=URL.createObjectURL(new Blob([contents],{type:raw?'text/plain;charset=utf-8':'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

function summary(s:State){
  const days=Object.keys(s.days).filter(k=>s.days[k]>0).sort()
  return [
    ['Letzter Lerntag',days.at(-1)?.split('-').reverse().join('.')??'–'],
    ['Lerntage',days.length],
    ['Lektionsschritte',Object.values(s.done).filter(Boolean).length],
    ['Geübte Lernkarten',Object.keys(s.reviews).length],
  ] as const
}

type PreviewProps={
  data:Preview
  close:()=>void
  refresh:()=>void
  finish:(next:State,mode:'add'|'replace')=>void
}
function ImportPreview({data,close,refresh,finish}:PreviewProps){
  const {state,restore,recovery}=useStudy()
  const {before,file,name}=data
  const dialog=useRef<HTMLDialogElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const alert=useRef<HTMLParagraphElement>(null)
  const [replace,confirmReplace]=useState(false)
  const [problem,warn]=useState('')
  const result=useMemo(()=>supplement(before,file),[before,file])
  const additions=result.rows.reduce((n,r)=>n+r.added,0)
  const current=summary(before)
  const incoming=summary(file)
  const stale=before!==state
  useLayoutEffect(()=>{
    const box=dialog.current!
    box.showModal()
    return ()=>box.close()
  },[])
  useLayoutEffect(()=>{
    heading.current?.focus({preventScroll:true})
    dialog.current?.scrollTo(0,0)
  },[replace,before,stale])
  useLayoutEffect(()=>{if(problem)alert.current?.focus()},[problem])
  function apply(mode:'add'|'replace'){
    if(stale||mode==='add'&&(!additions||recovery!==null))return
    const next=mode==='add'?result.state:file
    if(!restore(next,before)){
      warn('Speichern fehlgeschlagen. Dein bisheriger Lernstand bleibt in diesem Tab. Prüfe den freien Speicher und ob ein anderer Tab etwas geändert hat.')
      return
    }
    finish(next,mode)
  }
  function save(raw=false){
    try{
      if(raw&&recovery!==null)download(recovery,true)
      else download(portableProfile(before))
      warn('')
    }catch{warn('Der Download konnte nicht gestartet werden. Lass diesen Tab geöffnet und versuche es erneut.')}
  }
  return <dialog className="transfer-modal" ref={dialog} aria-labelledby="file-title" onCancel={e=>{e.preventDefault();close()}}
    onKeyDown={e=>{if(e.key==='Enter'&&e.repeat)e.preventDefault()}}>
    <div className="row between transfer-heading">
      <h2 id="file-title" tabIndex={-1} ref={heading}>{replace?'Lernstand ersetzen?':'Sicherung prüfen'}</h2>
      <button className="icon" aria-label="Vorschau schließen" onClick={close}><X/></button>
    </div>
    <div className="stack transfer-body">
      <div className="row transfer-file"><FileJson size={22} aria-hidden="true"/><strong><bdi>{name}</bdi></strong></div>
      {stale?<div className="warning stack">
        <p role="alert">Der Lernstand hat sich seit der Dateiauswahl geändert. Vergleiche die Datei erneut.</p>
        <button className="secondary" onClick={()=>{confirmReplace(false);warn('');refresh()}}>Vergleich aktualisieren</button>
      </div>:<>
        <table aria-label="Lernstände im Vergleich">
          <thead><tr><th scope="col">Lernstand</th><th scope="col">Hier</th><th scope="col">Datei</th></tr></thead>
          <tbody>{current.map(([label,value],i)=><tr key={label}>
            <th scope="row">{label}</th><td>{value}</td><td>{incoming[i][1]}</td>
          </tr>)}</tbody>
        </table>
        {result.rows.some(r=>r.here||r.file)&&<table aria-label="Eigene Inhalte im Vergleich">
          <thead><tr><th scope="col">Inhalte</th><th scope="col">Hier</th><th scope="col">Datei</th>
            {!replace&&recovery===null&&<th scope="col">Neu</th>}</tr></thead>
          <tbody>{result.rows.filter(r=>r.here||r.file).map(row=><tr key={row.label}>
            <th scope="row">{row.label}</th><td>{row.here}</td><td>{row.file}</td>
            {!replace&&recovery===null&&<td className="new-count">{row.added}</td>}
          </tr>)}</tbody>
        </table>}
        {problem&&<p ref={alert} tabIndex={-1} role="alert" className="warning">{problem}</p>}
        {replace?<div className="replace-box stack">
          <strong className="row"><ShieldAlert aria-hidden="true" size={21}/>Sichere zuerst deinen bisherigen Stand</strong>
          <p>Die Datei ersetzt deinen Lernstand, deine Einstellungen, Karten und Entwürfe. Deine bisherigen Daten werden dabei überschrieben.</p>
          {import.meta.env.DEV&&<p>Gespräche in diesem Tab und das Korrekturheft bleiben erhalten. Für einen frischen Gesprächsverlauf wähle vor dem Senden „Gespräch löschen“.</p>}
          {recovery!==null&&<>
            <p>Auch die unlesbaren Daten werden überschrieben. Eine Wiederherstellung ist danach nur mit einer Kopie möglich.</p>
            <button className="secondary" onClick={()=>save(true)}><Download/>Rohdaten herunterladen</button>
          </>}
          <button className="secondary" onClick={()=>save()}><Download/>Aktuellen Stand sichern</button>
          <div className="row between wrap transfer-actions">
            <button className="text-button" onClick={()=>{confirmReplace(false);warn('')}}><ArrowLeft/>Zurück</button>
            <button className="primary" onClick={()=>apply('replace')}>Lernstand ersetzen</button>
          </div>
        </div>:<>
          {result.full&&recovery===null&&<p className="warning">Deine Sammlung fasst höchstens 300 Karten. „Neu“ zeigt, wie viele noch hineinpassen. Um Platz zu schaffen, kannst du einzelne Karten vor dem Import entfernen.</p>}
          {recovery!==null?<p className="warning">Die gespeicherten Daten konnten nicht gelesen werden. Du kannst sie nach dem Vergleich durch die Sicherung ersetzen.</p>:
            additions?<div className="add-box stack">
              <strong>Nur neue Inhalte ergänzen</strong>
              <p>Du übernimmst neue Karten mit ihren Terminen sowie fehlende Texte, Notizen und Laborentwürfe. Vorhandene Einträge und dein Fortschritt bleiben erhalten.</p>
              <button className="primary" onClick={()=>apply('add')}><Plus/>{additions===1?'1 Eintrag ergänzen':additions+' Einträge ergänzen'}</button>
            </div>:!result.full&&<p className="muted">Keine neuen Karten oder Entwürfe zum Ergänzen. Für den gesamten Lernstand kannst du die Datei anstelle deiner bisherigen Daten verwenden.</p>}
          <div className="row wrap between transfer-actions">
            <button className="text-button" onClick={close}>Abbrechen</button>
            <button className="secondary" onClick={()=>{confirmReplace(true);warn('')}}>Alles ersetzen<ArrowRight/></button>
          </div>
        </>}
      </>}
    </div>
  </dialog>
}

export function Backup(){
  const {state,restore,recovery}=useStudy()
  const [preview,open]=useState<Preview>()
  const [undo,remember]=useState<Undo>()
  const [notice,setNotice]=useState({message:'',success:false})
  const {message}=notice
  function notify(message:string,success=false){setNotice({message,success})}
  const file=useRef<HTMLInputElement>(null)
  const cancelled=useRef(false)
  const request=useRef(0)
  const status=useRef<HTMLParagraphElement>(null)
  useLayoutEffect(()=>{
    if(!preview&&cancelled.current){file.current?.focus();cancelled.current=false}
    else if(message&&!preview)status.current?.focus()
  },[message,preview])
  useLayoutEffect(()=>()=>{request.current++},[])
  function save(raw=false){
    try{
      if(raw&&recovery!==null)download(recovery,true)
      else download(portableProfile(state))
    }catch{notify('Der Download konnte nicht gestartet werden. Bitte lass diesen Tab geöffnet und versuche es erneut.')}
  }
  async function inspect(selected:File){
    const id=++request.current
    notify('')
    if(selected.size>fileLimit){notify('Die Sicherung ist größer als 16 MB. Dein Stand bleibt erhalten.');return}
    try{
      const bytes=await selected.arrayBuffer()
      if(id!==request.current)return
      const contents=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
      open({name:selected.name,file:decode(contents),before:state})
    }catch{if(id===request.current)notify('Diese Datei ist keine gültige Sprachwerk-Sicherung. Dein Stand bleibt erhalten.')}
  }
  function close(){
    cancelled.current=true
    open(undefined)
  }
  function finish(next:State,mode:'add'|'replace'){
    remember(recovery===null?{after:next,before:state}:undefined)
    open(undefined)
    notify(mode==='replace'?'Sicherung eingelesen.':'Neue Inhalte ergänzt.',true)
  }
  function revert(){
    if(!undo||state!==undo.after)return
    if(!restore(undo.before,undo.after)){notify('Der vorherige Stand konnte nicht gespeichert werden.');return}
    remember(undefined)
    notify('Vorheriger Stand wiederhergestellt.',true)
  }
  return <section className="panel stack backup" aria-labelledby="backup-title">
    <h2 id="backup-title">Deine Daten</h2>
    <p>Die lokale App und GitHub Pages speichern deinen Lernstand getrennt. Lade hier eine Sicherung herunter und lies sie auf dem anderen Gerät oder in der anderen App ein. Vor dem Import kannst du beide Stände vergleichen.</p>
    {recovery!==null&&<div className="warning stack">
      <p>Die ursprünglichen Daten sind unlesbar. Lade sie vor dem Ersetzen als Textdatei herunter. Die normale Sicherung enthält nur deinen aktuellen Stand in diesem Tab.</p>
      <button className="secondary" onClick={()=>save(true)}><Download/>Rohdaten herunterladen</button>
    </div>}
    <div className="row wrap">
      <button className="primary" onClick={()=>save()}><Download/>Sicherung laden</button>
      <label className="secondary file"><Upload/>Sicherung einlesen<input ref={file} type="file" accept=".json,application/json" onChange={e=>{
        const choice=e.currentTarget.files?.[0]
        if(choice)void inspect(choice)
        e.currentTarget.value=''
      }}/></label>
    </div>
    <p role="status" className={notice.success?'saved':'warning'} tabIndex={-1} ref={status}>{message}</p>
    {undo&&state===undo.after&&<div className="row wrap between undo-import">
      <small className="grow">Bis du hier etwas änderst oder die Einstellungen verlässt, kannst du den Import rückgängig machen.</small>
      <button className="secondary" onClick={revert}><Undo2/>Rückgängig</button>
    </div>}
    <small>Die JSON-Datei enthält deine Texte im Klartext. Bewahre sie privat auf. Gespräche, Korrekturheft und Audioaufnahmen sind ausgenommen.</small>
    <details>
      <summary>Was wird übertragen?</summary>
      <p>Ein vollständiger Import übernimmt Einstellungen, Lernstand, Kursschritt, eigene Sätze und Karten, angeheftete Übungen, Entwürfe und erste Fassungen, Stichpunkte und Selbstchecks für Kurzvorträge, Notizen und Antworten im Hörstudio sowie deine Arbeit in den Programmierübungen und der Störungsanalyse.</p>
      <p>Beim Ergänzen haben deine bisherigen Einträge Vorrang. Lernstatistik und Einstellungen kommen nur beim Ersetzen mit.</p>
      {import.meta.env.PROD&&<p>Andere Seiten unter derselben Domain ({location.host}) können ebenfalls auf den lokalen Browserspeicher zugreifen. Lass vertrauliche Informationen weg.</p>}
    </details>
    {preview&&<ImportPreview data={preview} close={close} refresh={()=>open({...preview,before:state})} finish={finish}/>}
  </section>
}
