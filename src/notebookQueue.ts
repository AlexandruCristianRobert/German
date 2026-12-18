import type { Note } from './notebookStore'

// Oldest overdue item first, then new ones in the notebook's own order.
// Never rearrange the numbered list while the learner works.
export function readyNotes(notes:Note[],now:number){
  return notes.filter(n=>!n.review||n.review.due<=now)
    .sort((a,b)=>(a.review?.due??Infinity)-(b.review?.due??Infinity))
}
