import { useEffect, useRef, useState } from 'react'
import { Lightbulb, Plus } from 'lucide-react'
import { guidance } from './content/writing'
import { useStudy } from './store'
import { GermanKeys } from './GermanKeys'
import { ChangeView } from './ChangeView'
import type { Lesson } from './types'
import './writing.css'
import './change.css'

type Props={lesson:Lesson;sent:boolean;review:boolean;compare:()=>void;keepVersion:()=>void}
export default function Writing({lesson:{id,writing},sent,review,compare,keepVersion}:Props){
  const {state,set}=useStudy()
  const draft=state.drafts[id]||''
  const first=state.writingOriginals?.[id]
  const guide=guidance[id]
  const editor=useRef<HTMLTextAreaElement>(null)
  const model=useRef<HTMLHeadingElement>(null)
  const [tooLong,warn]=useState(false)
  const [expanded,toggle]=useState(false)
  const [notice,announce]=useState('')
  const count=draft.trim().split(/\s+/).filter(Boolean).length
  useEffect(()=>{if(review)model.current?.focus()},[review])
  function write(value:string){
    warn(false)
    announce('')
    set(s=>({...s,drafts:{...s.drafts,[id]:value}}))
  }
  function insert(phrase:string){
    const box=editor.current
    if(!box||sent)return
    const left=draft.slice(0,box.selectionStart)
    const right=draft.slice(box.selectionEnd)
    const prefix=left&& !/\s$/.test(left)?' ':''
    const suffix=/^[\s.,!?:;]/.test(right)?'':' '
    const part=prefix+phrase+suffix
    if(left.length+part.length+right.length>box.maxLength){warn(true);return}
    box.setRangeText(part,box.selectionStart,box.selectionEnd,'end')
    write(box.value)
    box.focus()
  }
  function forget(){
    if(!confirm('Erste Fassung löschen? Der aktuelle Entwurf bleibt erhalten.'))return
    set(s=>{
      const writingOriginals={...s.writingOriginals}
      delete writingOriginals[id]
      return {...s,writingOriginals}
    })
    toggle(false)
    announce('Erste Fassung gelöscht. Dein Entwurf bleibt erhalten.')
    editor.current?.focus()
  }
  return <div className="stack">
    <div className="writing-brief">
      <h3>{guide.format}</h3>
      <p className="muted">{guide.audience}</p>
      <p className="task">{writing.task}</p>
    </div>
    {!sent&&<details className="writing-tips">
      <summary>Formulierungshilfen und Schreibziele</summary>
      <ul>{writing.check.map(point=><li key={point}>{point}</li>)}</ul>
      <div className="row writing-hint"><Lightbulb size={19}/>{guide.focus}</div>
      <small>Wähle einen Satzanfang, um ihn an der Schreibmarke einzusetzen.</small>
      <div className="row wrap">
        {guide.start.map(part=><button type="button" className="secondary" key={part} onClick={()=>insert(part)}><Plus size={16}/>{part}</button>)}
      </div>
      {tooLong&&<p role="alert">Dieser Satzanfang passt nicht mehr in die 8.000 Zeichen.</p>}
    </details>}
    <div className="writing-editor">
      <div className="row between wrap">
        <label htmlFor="draft"><strong>Dein Text</strong></label>
        <small>{count} {count===1?'Wort':'Wörter'} · Entwurf in diesem Browser</small>
      </div>
      <textarea id="draft" ref={editor} rows={7} lang="de" placeholder="Schreib deine Antwort hier …" maxLength={8000} value={draft} disabled={sent}
        onChange={e=>write(e.target.value)}/>
      {!sent&&<GermanKeys editor={editor} change={write}/>}
      {notice&&<small aria-live="polite">{notice}</small>}
    </div>
    {first!==undefined&&<details onToggle={e=>toggle(e.currentTarget.open)}>
      <summary>{first===draft?'Erste Fassung gespeichert':'Änderungen zur ersten Fassung'}</summary>
      <div className="stack">
        {first===draft?<p>Wenn du deinen Text überarbeitest, siehst du die Unterschiede hier.</p>:expanded&&<ChangeView before={first} after={draft}/>}
        {!sent&&<div className="row wrap between">
          {first!==draft&&<button className="secondary" onClick={()=>{
            if(!confirm('Die erste Fassung wiederherstellen und den aktuellen Entwurf ersetzen?'))return
            write(first)
            announce('Erste Fassung wiederhergestellt.')
            editor.current?.focus()
          }}>Erste Fassung wiederherstellen</button>}
          <button className="text-button" onClick={forget}>Erste Fassung löschen</button>
        </div>}
      </div>
    </details>}
    {!review?<button className="primary" disabled={!draft.trim()} onClick={()=>{keepVersion();compare()}}>Mit Beispiel vergleichen</button>:
      <div className="soft stack">
        <h3 tabIndex={-1} ref={model}>Beispielantwort</h3>
        <p className="prewrap">{writing.model}</p>
        <div className="row writing-hint"><Lightbulb size={19}/>{guide.focus}</div>
        {!sent&&<button className="text-button" onClick={()=>{keepVersion();editor.current?.focus()}}>Meinen Text überarbeiten</button>}
      </div>}
  </div>
}
