import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useStudy } from './store'
import { OwnEditor } from './OwnEditor'
import { cleanDraft, draftProblem, sameOwn, saveOwn } from './ownLogic'
import type { OwnCard, OwnDraft } from './ownTypes'
import './ownModal.css'

function newId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
}
function sameDraft(a:OwnDraft,b:OwnDraft){
  return a.term===b.term&&a.meaning===b.meaning&&a.track===b.track&&
    a.gap===b.gap&&a.example===b.example&&a.origin===b.origin
}
type Props={initial:OwnDraft;previous?:OwnCard;close:(card?:OwnCard)=>void}

export default function OwnModal({initial,previous,close}:Props){
  const {state,set,error:storageFailed}=useStudy()
  const [original]=useState(initial)
  const [draft,change]=useState(original)
  const [pending,wait]=useState('')
  const [error,warn]=useState('')
  const heading=useRef<HTMLHeadingElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const title=useId()
  const dirty=!sameDraft(original,draft)
  const conflict=previous&&!sameOwn(state.own?.find(c=>c.id===previous.id),previous)
  const message=conflict?'Diese Karte wurde in einem anderen Tab geändert oder gelöscht. Kopiere deine Eingaben, bevor du den Editor schließt.':error
  useLayoutEffect(()=>{
    const box=dialog.current!
    box.showModal()
    heading.current?.focus({preventScroll:true})
    return ()=>box.close()
  },[])
  useEffect(()=>{
    if(!dirty)return
    function confirmExit(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',confirmExit)
    return ()=>window.removeEventListener('beforeunload',confirmExit)
  },[dirty])
  useLayoutEffect(()=>{
    if(!pending)return
    const saved=state.own?.find(c=>c.id===pending)
    if(saved&&sameDraft(saved,cleanDraft(draft)))close(saved)
    else{wait('');warn('Deine Karte konnte nicht übernommen werden. Bitte prüfe die Eingaben.')}
  },[pending,state.own,draft,close])

  function submit(){
    if(pending||conflict)return
    const item=cleanDraft(draft)
    const issue=draftProblem(item,state.own??[],previous?.id)
    if(issue){warn(issue);return}
    const id=previous?.id??newId()
    wait(id)
    set(s=>saveOwn(s,item,id,previous))
  }
  function cancel(){
    if(!dirty||confirm('Änderungen an dieser Karte verwerfen?'))close()
  }
  return createPortal(<dialog className="own-modal" ref={dialog} aria-labelledby={title}
    onCancel={e=>{e.preventDefault();cancel()}}>
    <div className="row between own-dialog-head">
      <h2 tabIndex={-1} ref={heading} id={title}>{previous?'Karte bearbeiten':'Neue Karte'}</h2>
      <button className="icon" aria-label="Editor schließen" onClick={cancel}><X/></button>
    </div>
    <div className="own-dialog-body">
      {previous?.review&&<p className="muted">Wenn du Ausdruck, Bedeutung oder Lösung änderst, übst du die Karte wieder von vorn.</p>}
      <OwnEditor draft={draft} change={value=>{change(value);warn('')}} error={message} save={submit} cancel={cancel}/>
      {storageFailed?<p role="alert" className="warning">Lokales Speichern ist blockiert. Sichere deinen Stand vor dem Schließen über die Einstellungen.</p>:
        <small>Deine Karten bleiben in diesem Browser und sind in der Sicherung enthalten.</small>}
    </div>
  </dialog>,document.body)
}
