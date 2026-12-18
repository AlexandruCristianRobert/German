import { useEffect, useState } from 'react'
import { ArrowRight, BookMarked, Trash2 } from 'lucide-react'
import { ReadReply } from './TutorVoice'
import { record } from './learning'
import { ChangeDetails } from './ChangeView'
import './change.css'
import { useStudy } from './store'

export type Note={original:string;correction:string;explanation:string}
const notebookKey='sprachwerk.notebook.v1'
export const sameNote=(a:Note,b:Pick<Note,'original'|'correction'>)=>a.original===b.original&&a.correction===b.correction
function loadNotes():Note[]{
  const data=JSON.parse(localStorage.getItem(notebookKey)??'[]')
  if(!Array.isArray(data)||!data.every(v=>v&&[v.original,v.correction,v.explanation].every(t=>typeof t==='string')))throw Error('notebook')
  return data
}
export function useNotes(){
  const [unavailable,fail]=useState(false)
  const [notes,update]=useState<Note[]>([])
  useEffect(()=>{
    function refresh(e?:StorageEvent){
      if(e&&e.key!==null&&e.key!==notebookKey)return
      try{update(loadNotes());fail(false)}
      catch{update([]);fail(true)}
    }
    window.addEventListener('storage',refresh)
    refresh()
    return ()=>window.removeEventListener('storage',refresh)
  },[])
  async function commit(item:Note,remove:boolean){
    function apply(){
      const latest=loadNotes().filter(n=>!sameNote(n,item))
      if(!remove)latest.unshift(item)
      localStorage.setItem(notebookKey,JSON.stringify(latest))
      update(latest);fail(false)
    }
    try{
      if(navigator.locks)await navigator.locks.request(notebookKey,apply)
      else apply()
    }catch{fail(true)}
  }
  return {notes,save:(item:Note)=>commit(item,false),forget:(item:Note)=>commit(item,true),unavailable}
}
type BookProps={notes:Note[];forget:(n:Note)=>void;close:()=>void;start?:Note}
export function Notebook({notes,forget,close,start}:BookProps){
  const [selection,select]=useState(start??notes[0])
  const index=Math.max(0,notes.findIndex(n=>selection&&sameNote(n,selection)))
  const item=notes[index]
  useEffect(()=>{select(item)},[item])
  return <section className="panel stack">
    <div className="row between wrap"><h2 className="row"><BookMarked/>Korrekturheft</h2>
      <button className="text-button" onClick={close}>Zum Gespräch</button></div>
    {!item?<p>Merke dir eine Korrektur aus dem Gespräch, um sie später hier zu üben.</p>:
      <Entry key={JSON.stringify([item.original,item.correction])} item={item} index={index} count={notes.length}
        forget={forget} next={()=>select(notes[(index+1)%notes.length])}/>}
    <small>Nur in diesem Browser gespeichert. Das Heft ist von der Sicherung und dem Löschen des Gesprächs ausgenommen.</small>
  </section>
}

function Entry({item,index,count,forget,next}:{item:Note;index:number;count:number;forget:(n:Note)=>void;next:()=>void}){
  const [draft,edit]=useState('')
  const [open,show]=useState(false)
  const {set}=useStudy()
  function compare(){
    set(s=>record(s))
    show(true)
  }
  return <>
      <div className="row between"><strong>{index+1} von {count}</strong>
        <button className="text-button" onClick={()=>{
          if(confirm('Diesen Eintrag aus dem Korrekturheft löschen?'))forget(item)
        }}><Trash2/>Eintrag löschen</button>
      </div>
      <div className="soft prewrap">{item.original}</div>
      <label>Wie würdest du es jetzt sagen?
        <textarea value={draft} onChange={e=>edit(e.target.value)} rows={4} maxLength={8000}/>
      </label>
      {!open?<button className="primary" disabled={!draft.trim()} onClick={compare}>Vergleichen</button>:
        <div className="feedback stack">
          <div role="status"><h3>{draft===item.correction?'Wie im Vorschlag!':'Vorschlag aus dem Gespräch'}</h3></div>
          <p className="prewrap">{item.correction}</p><p>{item.explanation}</p>
          {draft!==item.correction&&<ChangeDetails title="Deine neue Antwort vergleichen" before={draft} after={item.correction}/>}
          {item.original!==item.correction&&<ChangeDetails title="Änderungen am Original" before={item.original} after={item.correction}/>}
          <ReadReply text={item.correction}/>
        </div>}
      <div className="row between wrap">
        <small>Auch andere Formulierungen können richtig sein.</small>
        {count>1&&<button className="text-button" onClick={next}>Weiter<ArrowRight/></button>}
      </div>
    </>
}
