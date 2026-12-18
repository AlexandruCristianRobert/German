import type {Debrief,Message} from './missionTypes'

export type Turn=Message&{correction?:string;explanation?:string;report?:Debrief}

const roleAt=(i:number)=>i%2?'assistant':'user'
export function isConversation(value:unknown,review=false):value is Message[]{
  return Array.isArray(value)&&value.length>0&&value.length<=21&&value.length%2===(review?0:1)&&
    value.every((m,i)=>m&&m.role===roleAt(i)&&typeof m.text==='string'&&m.text.trim()&&m.text.length<=9000)
}

const short=(s:unknown):s is string=>typeof s==='string'&&!!s.trim()&&s.length<=1600
export function isDebrief(data:unknown):data is Debrief{
  const review=data as Debrief|undefined
  return !!review&&Number.isInteger(review.rounds)&&review.rounds>=1&&review.rounds<=10&&
    [review.strength,review.language,review.challenge].every(short)&&
    Array.isArray(review.goals)&&review.goals.length===3&&
    review.goals.every(g=>g&&['met','partial','open'].includes(g.status)&&short(g.tip)&&
      typeof g.quote==='string'&&g.quote.length<=280&&(g.status==='open'?g.quote==='':g.quote.trim().length>0))
}

// Keep only complete exchanges. No corrections, saved notes or evaluations
// are included in a subsequent message, even when stored with the same turn.
export function conversation(history:Turn[],user?:Message):Message[]{
  const encoder=new TextEncoder()
  const turns=history.slice(-20).map(({role,text})=>({role,text}))
  // Keep the visible history intact if an older client saved an oversized reply.
  const oversized=turns.findLastIndex(t=>t.text.length>9000)
  if(oversized>=0)turns.splice(0,2*(1+Math.floor(oversized/2)))
  if(user)turns.push({role:'user',text:user.text})
  while(turns.length>=2&&encoder.encode(JSON.stringify(turns)).length>70000)turns.splice(0,2)
  return turns
}

export function readConversation(text:string):Turn[]{
  const history=JSON.parse(text)
  if(!Array.isArray(history)||history.length%2||history.length>60)return []
  if(!history.every((m,i)=>m&&m.role===roleAt(i)&&typeof m.text==='string'&&!!m.text.trim()&&
    [m.correction,m.explanation].every(v=>v==null||typeof v==='string')))return []
  return history.map(({role,text,correction,explanation,report})=>({
    role,text,correction:correction??undefined,explanation:explanation??undefined,report:role==='assistant'&&isDebrief(report)?report:undefined,
  }))
}
