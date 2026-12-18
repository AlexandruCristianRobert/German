import { BookMarked, ChevronRight } from 'lucide-react'
import { useStudy } from './store'
import { useNotes } from './notebookStore'
import { readyNotes } from './notebookQueue'

export default function NotebookReminder(){
  const {notes}=useNotes()
  const {now}=useStudy()
  const count=readyNotes(notes,now.getTime()).length
  if(!count)return null
  return <a className="panel row daily-invite" style={{gridColumn:'1/-1'}} href="#tutor/heft">
    <span><BookMarked/></span>
    <div className="grow">
      <strong>Korrekturheft</strong>
      <p className="muted">{count===1?'Eine Korrektur üben':count+' Korrekturen üben'}</p>
    </div>
    <ChevronRight/>
  </a>
}
