import { useLayoutEffect, useRef, useState } from 'react'
import { IndentDecrease, IndentIncrease, Play, RotateCcw } from 'lucide-react'
import { indent, lineRange } from './yamlWork'
import { yamlLimit, type Diagnostic } from './yamlTypes'

interface Props{
  source:string
  starter:string
  issue?:Diagnostic
  busy:boolean
  write:(source:string)=>void
  run:()=>void
}

export function YamlEditor({source,starter,issue,busy,write,run}:Props){
  const editor=useRef<HTMLTextAreaElement>(null)
  const gutter=useRef<HTMLDivElement>(null)
  const alert=useRef<HTMLDivElement>(null)
  const [notice,warn]=useState(false)
  const lines=source.split('\n')
  function scroll(){if(editor.current&&gutter.current)gutter.current.scrollTop=editor.current.scrollTop}
  useLayoutEffect(()=>{scroll();warn(false)},[source])
  useLayoutEffect(()=>{if(issue)alert.current?.focus()},[issue])
  function move(outdent:boolean){
    const box=editor.current!
    const updated=indent(source,box.selectionStart,box.selectionEnd,outdent)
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
    box.scrollTop=Math.max(0,(line-3)*parseFloat(getComputedStyle(box).lineHeight))
    box.scrollLeft=0
    scroll()
  }
  return <div className="yaml-code stack">
    <div className="row wrap between">
      <label htmlFor="yaml-source"><strong>Deine Pipeline</strong></label>
      <button className="text-button" disabled={busy||source===starter} onClick={()=>{
        if(confirm('Den YAML-Entwurf durch den Ausgangscode ersetzen?')){
          write(starter)
          editor.current?.focus()
        }
      }}><RotateCcw/>Zurücksetzen</button>
    </div>
    <div className="yaml-editor">
      <div className="yaml-numbers" ref={gutter} aria-hidden="true">
        {lines.map((_,i)=><span className={issue?.line===i+1?'fault':''} key={i}>{i+1}</span>)}
      </div>
      <textarea id="yaml-source" spellCheck={false} aria-describedby={issue?'yaml-help yaml-error':'yaml-help'} aria-invalid={!!issue}
        autoComplete="off" autoCorrect="off" autoCapitalize="off" wrap="off" ref={editor} rows={Math.min(17,Math.max(9,starter.split('\n').length))}
        maxLength={yamlLimit} value={source} readOnly={busy} onScroll={scroll} onChange={e=>write(e.target.value)}
        onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();run()}}}/>
    </div>
    <div className="row wrap between">
      <div className="row wrap">
        <button className="text-button" disabled={busy} onClick={()=>move(false)}><IndentIncrease/>Einrücken</button>
        <button className="text-button" disabled={busy} onClick={()=>move(true)}><IndentDecrease/>Ausrücken</button>
      </div>
      <small>{source.length} / {yamlLimit}</small>
    </div>
    {notice&&<p className="warning" role="alert">Zum Einrücken fehlen freie Zeichen.</p>}
    <small id="yaml-help">„Einrücken“ und „Ausrücken“ ändern die Auswahl oder Zeile um zwei Leerzeichen. Entwürfe bleiben im Browser. Verwende nur Beispieldaten.</small>
    <div className="row wrap between">
      <button className="primary" disabled={busy||!source.trim()} onClick={run}><Play/>{busy?'Prüfung läuft …':'YAML prüfen'}</button>
      <small>Strg + Eingabe</small>
    </div>
    {issue&&<div className="warning" id="yaml-error" role="alert" ref={alert} tabIndex={-1}>
      {issue.line&&<strong>Zeile {issue.line}{issue.column?', Spalte '+issue.column:''}</strong>}
      <p>{issue.message}</p>
      {issue.line&&<button className="text-button" onClick={()=>jump(issue.line!)}>Zeile auswählen</button>}
    </div>}
  </div>
}
