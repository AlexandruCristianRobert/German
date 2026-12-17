import { markPlan } from './planState'
import type { Puzzle } from './content/syntax'
import type { State } from './learning'
import { localDay, nextReview, normalize, record } from './learning'
import { byTrack, findLesson, trackKeys } from './content'
import type { Track } from './types'

export const orders=(p:Puzzle)=>[p.parts.map((_,i)=>i),...p.variants??[]]
export const sentence=(p:Puzzle,order:number[])=>[p.start,...order.map(i=>p.parts[i])].join(' ')+'.'

export function matches(p:Puzzle,attempt:string) {
  const clean=(s:string)=>normalize(s).replace(/[.!?]$/u,'').replace(/\s*,\s*/gu,', ').trim()
  return orders(p).some(o=>clean(sentence(p,o))===clean(attempt))
}

export function shuffled(p:Puzzle,random=Math.random) {
  const indices=p.parts.map((_,i)=>i)
  for(let i=indices.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[indices[i],indices[j]]=[indices[j],indices[i]]
  }
  // The missing finite verb or subject is a better clue than starting with the answer.
  for(let i=0;i<indices.length;i++){
    if(!matches(p,sentence(p,indices)))return indices
    indices.push(indices.shift()!)
  }
  return indices.reverse()
}

export function saveSyntax(s:State,id:string,independent:boolean,date=new Date()):State {
  const previous=s.syntax?.[id]
  const day=localDay(date)
  const next=nextReview(previous,independent?'good':'again',date.getTime())
  const updated=previous?.day===day?s:record(s,date)
  return markPlan({...updated,syntax:{...s.syntax,[id]:{...next,day}}},'syntax',id,independent,day)
}

// Draw up to five. Due first, then unseen. Offer optional early practice only when caught up.
export function makeRound(data:Puzzle[],s:State,track:Track|'mix',now:number,first?:string,previous:string[]=[]) {
  const mixed=Array.from({length:Math.max(...trackKeys.map(t=>byTrack(t).length))},(_,i)=>
    trackKeys.map(t=>byTrack(t)[i]?.id)).flat()
  const eligible=data.filter(p=>track==='mix'||findLesson(p.id)?.track===track)
    .sort((a,b)=>mixed.indexOf(a.id)-mixed.indexOf(b.id))
  const due=(p:Puzzle)=>s.syntax?.[p.id]?.due
  const queue=eligible.filter(p=>due(p)===undefined||due(p)!<=now)
  const pool=queue.length?queue:eligible
  const sorted=pool.sort((a,b)=>{
    const time=(due(a)??Infinity)-(due(b)??Infinity)
    if(queue.length)return time||0
    // Continue through all early items before returning to the first group.
    return time||mixed.indexOf(a.id)-mixed.indexOf(b.id)
  })
  if(!queue.length&&previous.length){
    const end=sorted.findIndex(p=>p.id===previous.at(-1))
    if(end>=0)sorted.push(...sorted.splice(0,end+1))
  }
  const priority=eligible.find(p=>p.id===first)
  if(priority&&!sorted.includes(priority))sorted.unshift(priority)
  else if(priority){sorted.splice(sorted.indexOf(priority),1);sorted.unshift(priority)}
  return sorted.slice(0,5)
}
