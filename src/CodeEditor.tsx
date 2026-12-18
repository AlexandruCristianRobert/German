import { useLayoutEffect, useRef, useState } from 'react'
import { IndentDecrease, IndentIncrease, Play, RotateCcw } from 'lucide-react'
import { indent, lineRange } from './codeTools'
import './codeEditor.css'

interface Props{
  source:string
  starter:string
  id:string
  limit:number
  label:string
  button:string
  reset:string
  stop?:()=>void
  issue?:{message:string;line?:number;column?:number}
  blocked?:boolean
  busy:boolean
  write:(source:string)=>void
  run:()=>void
}

export function CodeEditor({id,limit,label,button,reset,stop,source,starter,issue,blocked,busy,write,run}:Props){
  const editor=useRef<HTMLTextAreaElement>(null)
  const gutter=useRef<HTMLDivElement>(null)
  const alert=useRef<HTMLDivElement>(null)
  const [wrap,soft]=useState(()=>matchMedia('(max-width:560px)').matches)
  const [notice,warn]=useState(false)
  const lines=source.split('\n')
  function scroll(){if(editor.current&&gutter.current)gutter.current.scrollTop=editor.current.scrollTop}
  useLayoutEffect(()=>{scroll();warn(false)},[source,wrap])
  useLayoutEffect(()=>{
    if(issue&&(document.activeElement===document.body||document.activeElement?.closest('.lab-code')))alert.current?.focus()
  },[issue])
  function move(outdent:boolean){
    const box=editor.current!
    const updated=indent(source,box.selectionStart,box.selectionEnd,outdent,limit)
    if(!updated){warn(true);box.focus();return}
    const top=box.scrollTop
    write(updated.source)
    requestAnimationFrame(()=>{
      box.focus()
      box.setSelectionRange(updated.start,updated.end)
      box.scrollTop=top
      scroll()
    })
  }
  function jump(line:number){
    const box=editor.current!
    const {start,end}=lineRange(source,line)
    box.focus()
    box.setSelectionRange(start,end)
    if(!wrap)box.scrollTop=Math.max(0,(line-3)*parseFloat(getComputedStyle(box).lineHeight))
    box.scrollLeft=0
    scroll()
  }
  return <div className="lab-code stack">
    <div className="row wrap between">
      <label htmlFor={id}><strong>{label}</strong></label>
      <button className="text-button" disabled={busy||source===starter} onClick={()=>{
        if(confirm(reset)){
          write(starter)
          editor.current?.focus()
        }
      }}><RotateCcw/>Zurücksetzen</button>
    </div>
    <div className={'lab-editor'+(wrap?' lab-wrap':'')}>
      <div className="lab-numbers" ref={gutter} aria-hidden="true">
        {lines.map((_,i)=><span className={issue?.line===i+1?'fault':''} key={i}>{i+1}</span>)}
      </div>
      <textarea id={id} spellCheck={false} aria-describedby={issue?'lab-help lab-error':'lab-help'} aria-invalid={!!issue}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" wrap={wrap?'soft':'off'} ref={editor} rows={Math.min(17,Math.max(7,starter.split('\n').length))}
        maxLength={limit} value={source} readOnly={busy} onScroll={scroll} onChange={e=>write(e.target.value)}
        onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy&&!blocked&&!e.repeat)run()}}}/>
    </div>
    <div className="row wrap between">
      <div className="row wrap">
        <button className="text-button" disabled={busy} onClick={()=>move(false)}><IndentIncrease/>Einrücken</button>
        <button className="text-button" disabled={busy} onClick={()=>move(true)}><IndentDecrease/>Ausrücken</button>
      </div>
      <label className="checkbox row lab-wrap-toggle"><input type="checkbox" checked={wrap} onChange={e=>soft(e.target.checked)}/>Zeilen umbrechen</label>
      <small>{source.length} / {limit}</small>
    </div>
    {notice&&<p className="warning" role="alert">Zum Einrücken fehlen freie Zeichen.</p>}
    <small id="lab-help">„Einrücken“ und „Ausrücken“ ändern die Auswahl oder Zeile um zwei Leerzeichen. Entwürfe bleiben im Browser. Verwende nur Beispieldaten.</small>
    <div className="row wrap between">
      <button className="primary" aria-keyshortcuts="Control+Enter Meta+Enter" disabled={busy||blocked||!source.trim()} onClick={run}><Play/>{busy?'Prüfung läuft …':button}</button>
      {busy&&stop&&<button className="text-button" onClick={stop}>Abbrechen</button>}
      <small>Strg + Eingabe</small>
    </div>
    {issue&&<div className="warning" id="lab-error" role="alert" ref={alert} tabIndex={-1}>
      {issue.line&&<strong>Zeile {issue.line}{issue.column?', Spalte '+issue.column:''}</strong>}
      <p>{issue.message}</p>
      {issue.line&&<button className="text-button" onClick={()=>jump(issue.line!)}>Zeile auswählen</button>}
    </div>}
  </div>
}
