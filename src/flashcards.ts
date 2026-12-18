import {localDay, record, schedule, type Rating, type State} from './learning'

// Free self-assessment and writing the German expression in context are
// different tasks. Neither should award another point on an immediate retry.
export function rateFlashcard(s:State,id:string,rating:Rating,now:Date){
  const next=schedule(s,id,rating,now.getTime())
  const day=localDay(now)
  if(next.flashDays?.[id]===day)return next
  return {...record(next,now),flashDays:{...next.flashDays,[id]:day}}
}

export function shortReview(s:State,id:string,time:number){
  const memory=s.reviews[id]
  return memory?.level===0&&memory.due>time
}
