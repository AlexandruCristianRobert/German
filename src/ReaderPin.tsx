import { Bookmark } from 'lucide-react'
import type { Article } from './readerTypes'
import { useStudy } from './store'
import { logFor, pinReaderWord } from './readerLogic'

export function Pin({article,index,description,onRemove}:{
  article:Article;index:number;description?:string;onRemove?:()=>void
}){
  const {state,set}=useStudy()
  const pinned=logFor(state,article.id).pinned.includes(index)
  return <button type="button" className="text-button" aria-pressed={pinned} aria-describedby={description} onClick={()=>{
    if(pinned)onRemove?.()
    set(s=>pinReaderWord(s,article,index))
  }}>
    <Bookmark fill={pinned?'currentColor':'none'}/>{pinned?'Gemerkten Ausdruck entfernen':'Ausdruck merken'}
  </button>
}
