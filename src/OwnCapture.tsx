import { createContext, lazy, Suspense, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { BookPlus, Check } from 'lucide-react'
import type { OwnDraft, OwnCard } from './ownTypes'
import { useStudy } from './store'

const OwnModal=lazy(()=>import('./OwnModal'))

type OpenRequest={
  source?:Element|null
  initial:OwnDraft
  previous?:OwnCard
  done:(card:OwnCard,index:number)=>void
}
const Editor=createContext<((request:OpenRequest)=>void)|null>(null)
export function useOwnEditor(){
  const show=useContext(Editor)
  if(!show)throw Error('Missing card editor')
  return show
}

// Keep the draft alive when Back changes the hash route or another tab
// unpins the source expression. The native dialog still handles Escape.
export function OwnHost({children}:{children:ReactNode}){
  const [request,open]=useState<OpenRequest>()
  const [notice,announce]=useState('')
  const opener=useRef<Element|null>(null)
  const {state}=useStudy()
  useEffect(()=>{
    const clear=()=>announce('')
    window.addEventListener('hashchange',clear)
    return ()=>window.removeEventListener('hashchange',clear)
  },[])
  function show(next:OpenRequest){
    announce('')
    opener.current=next.source??document.querySelector('main')
    open(next)
  }
  function finish(card?:OwnCard){
    open(undefined)
    if(!opener.current?.isConnected){
      if(card)announce(card.id)
      requestAnimationFrame(()=>document.querySelector<HTMLElement>('#content')?.focus({preventScroll:true}))
    }else if(card)request?.done(card,state.own?.findIndex(c=>c.id===card.id)??0)
  }
  return <Editor.Provider value={show}>
    {notice&&state.own?.some(c=>c.id===notice)&&<div className="soft" role="status">
      Karte übernommen. <a className="text-button" href="#eigen">Eigene Karten öffnen</a>
    </div>}
    {children}
    {request&&<Suspense fallback={<small role="status">Karte wird geöffnet …</small>}>
      <OwnModal initial={request.initial} previous={request.previous} close={finish}/>
    </Suspense>}
  </Editor.Provider>
}

type Props={draft:OwnDraft;label:string;compact?:boolean;onOpen?:()=>void}
export function OwnCapture({draft,label,compact=false,onOpen}:Props){
  const {state}=useStudy()
  const edit=useOwnEditor()
  const [id,saved]=useState('')
  const card=id?state.own?.find(c=>c.id===id):undefined
  return <>
    <button className={compact?'icon':'text-button'} type="button" aria-label={label}
      aria-haspopup="dialog" title={label} onClick={e=>{
        if(onOpen)onOpen()
        else e.currentTarget.closest('main')?.querySelectorAll('audio').forEach(a=>a.pause())
        edit({source:e.currentTarget,initial:draft,done:next=>saved(next.id)})
      }}><BookPlus/>{!compact&&'Karte erstellen'}</button>
    {card&&<span className="own-captured" role="status"><Check size={16}/> <a href="#eigen">„{card.term}“ in Eigene Karten</a></span>}
  </>
}
