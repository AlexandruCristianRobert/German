import {deck, type Card} from './content'
import {localDay, offset, type State} from './learning'
import type {OwnCard} from './ownTypes'

type Source={kind:'own';card:OwnCard}|{kind:'lesson';card:Card}
export type Entry=Source&{due:number;weak:boolean}
export function scheduled(state:State,focus:State['focus']):Entry[]{
  const entries:Entry[]=[]
  for(const card of deck){
    const memory=state.reviews[card.id]
    if(memory&&(focus==='mix'||focus===card.lesson.track)){
      const helped=state.recall?.[card.id]?.independent===false
      entries.push({kind:'lesson',card,due:memory.due,weak:memory.level===0||helped})
    }
  }
  for(const card of state.own??[]){
    if(card.review&&(focus==='mix'||focus===card.track)){
      entries.push({kind:'own',card,due:card.review.due,weak:card.review.level===0||card.retryAfter!==undefined})
    }
  }
  return entries.sort((a,b)=>a.due-b.due)
}

// A day is a local calendar date, including during daylight saving changes.
// Overdue items appear under Today. Keep later-today items out of "due now".
export function overview(state:State,now:Date,focus:State['focus']){
  const list=scheduled(state,focus)
  const days=Array.from({length:7},(_,i)=>({date:offset(now,i),items:[] as Entry[]}))
  const dates=days.map(d=>localDay(d.date))
  const due:Entry[]=[]
  for(const entry of list){
    if(entry.due<=now.getTime()){
      due.push(entry)
      days[0].items.push(entry)
    }else{
      const index=dates.indexOf(localDay(new Date(entry.due)))
      if(index>=0)days[index].items.push(entry)
    }
  }
  return {list,days,due,weak:list.filter(e=>e.weak),next:list[due.length]}
}

// Alternate the two libraries, keeping deadline order within each source.
// A large backlog in either one should never hide the other completely.
export function batch(entries:Entry[]):Entry[]{
  const queue:Entry[]=[]
  const pending=entries.slice()
  while(queue.length<6&&pending.length){
    const i=pending.findIndex(e=>e.kind!==queue.at(-1)?.kind)
    queue.push(...pending.splice(Math.max(0,i),1))
  }
  return queue
}
