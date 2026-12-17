import { useState } from 'react'
import { ArrowRight, BookMarked, Trash2 } from 'lucide-react'
import { ReadReply } from './Media'
import { normalize, record } from './learning'
import { useStudy } from './store'

export type Note={original:string;correction:string;explanation:string}
const notebookKey='sprachwerk.notebook.v1'
export function useNotes(){
  const [unavailable,fail]=useState(false)
  const [notes,update]=useState<Note[]>(()=>{
    try{
      const data:Note[]=JSON.parse(localStorage.getItem(notebookKey)||'[]')
      return Array.isArray(data)?data.filter(v=>v&&[v.original,v.correction,v.explanation].every(t=>typeof t==='string')):[]
    }catch{return []}
  })
  function commit(value:Note[]){
    try{localStorage.setItem(notebookKey,JSON.stringify(value));fail(false);update(value)}
    catch{fail(true)}
  }
  function forget(item:Note){commit(notes.filter(n=>n!==item))}
  function save(item:Note){commit([item,...notes])}
  return {notes,save,forget,unavailable}
}
export function Notebook({notes,forget,close}:{notes:Note[];forget:(n:Note)=>void;close:()=>void}){
  const [index,go]=useState(0)
  const [draft,edit]=useState('')
  const [open,show]=useState(false)
  const {set}=useStudy()
  const item=notes[index]
  function move(i:number){
    go(i);edit('');show(false)
  }
  function compare(){
    set(s=>record(s))
    show(true)
  }
  return <section className="panel stack">
    <div className="row between wrap"><h2 className="row"><BookMarked/>Korrekturheft</h2>
      <button className="text-button" onClick={close}>Zum Gespräch</button></div>
    {!item?<p>Merke dir eine Korrektur aus dem Gespräch, um sie später hier zu üben.</p>:<>
      <div className="row between"><strong>{index+1} von {notes.length}</strong>
        <button className="text-button" onClick={()=>{
          if(confirm('Diesen Eintrag aus dem Korrekturheft löschen?')){forget(item);move(0)}
        }}><Trash2/>Eintrag löschen</button>
      </div>
      <div className="soft prewrap">{item.original}</div>
      <label>Wie würdest du es jetzt sagen?
        <textarea value={draft} onChange={e=>edit(e.target.value)} rows={4} maxLength={8000}/>
      </label>
      {!open?<button className="primary" disabled={!draft.trim()} onClick={compare}>Vergleichen</button>:
        <div className="feedback good" role="status">
          <h3>{normalize(draft)===normalize(item.correction)?'Wie im Vorschlag!':'Vorschlag aus dem Gespräch'}</h3>
          <p className="prewrap">{item.correction}</p><p>{item.explanation}</p>
          <ReadReply text={item.correction}/>
        </div>}
      <div className="row between wrap">
        <small>Auch andere Formulierungen können richtig sein.</small>
        {notes.length>1&&<button className="text-button" onClick={()=>move((index+1)%notes.length)}>Weiter<ArrowRight/></button>}
      </div>
    </>}
    <small>Nur in diesem Browser gespeichert. Das Heft ist von der Sicherung und dem Löschen des Gesprächs ausgenommen.</small>
  </section>
}
