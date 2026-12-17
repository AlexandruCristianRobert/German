import { markPlan } from './planState'
import { byTrack, findLesson, lessons, trackKeys } from './content'
import { localDay, nextReview, record, type Rating, type State } from './learning'

// Keep the learner's preferred path, then handle overdue practice before new material.
export function shadowQueue(state:State,filter:string|undefined,now:Date){
  const first=findLesson(filter??'')
  const track=first?.track??trackKeys.find(k=>k===filter)
  const list=track?byTrack(track):[...lessons].sort((a,b)=>byTrack(a.track).indexOf(a)-byTrack(b.track).indexOf(b))
  const priority=(id:string)=>{
    const memory=state.shadow?.[id]
    if(!memory)return now.getTime()+0.5
    return memory.due
  }
  list.sort((a,b)=>a===first?-1:b===first?1:priority(a.id)-priority(b.id))
  return list
}

export function nextTopic(state:State,filter:string,now:Date,id:string){
  const queue=shadowQueue(state,filter,now)
  const index=queue.findIndex(l=>l.id===id)
  const others=queue.filter(l=>l.id!==id)
  const current=state.shadow?.[id]
  // If a task was skipped, continue through the remaining topics in order.
  if(index>=0&&(!current||current.due<=now.getTime()))return queue[(index+1)%queue.length]
  return others[0]
}

export function markSpoken(state:State,id:string,rating:Rating,now=new Date()):State{
  const previous=state.shadow?.[id]
  const day=localDay(now)
  const memory=nextReview(previous,rating,now.getTime())
  const updated=previous?.day===day?state:record(state,now)
  return markPlan({...updated,shadow:{...updated.shadow,[id]:{...memory,day}}},'shadow',id,rating!=='again',day)
}

export const phraseFile=(id:string,i:number)=>'./audio/'+id+'-shadow-'+i+'.mp3'
export function secondsToRepeat(duration:number,speed:number){
  const seconds=Number.isFinite(duration)&&duration>0?duration:4
  return Math.min(20,Math.max(3,Math.ceil(seconds/speed)+1))
}
