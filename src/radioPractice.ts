import { localDay, record, type State } from './learning'
import { type Broadcast, type RadioId, type RadioLog, noteLimit, replyLimit } from './radioTypes'

const empty:RadioLog={notes:'',reply:'',choices:[-1,-1,-1],checked:false,withText:false}
export const radioEntry=(s:State,id:RadioId)=>s.radio?.[id]??empty
export const completeChoices=(choices:number[])=>choices.length===3&&choices.every(n=>[0,1,2].includes(n))
export const scoreRadio=(b:Broadcast,entry:RadioLog)=>b.questions.filter((q,i)=>entry.choices[i]===q.correct).length
export const radioWords=(s:string)=>s.match(/[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*/gu)?.length??0

export type RadioAction=
  | {type:'choose';question:number;choice:number}
  | {type:'notes'|'reply';text:string}
  | {type:'text'|'check'|'retry'}

export function updateRadio(s:State,b:Broadcast,previous:RadioLog,action:RadioAction,now=new Date()):State{
  if(radioEntry(s,b.id)!==previous)return s
  const entry={...previous}
  let source=s
  switch(action.type){
    case 'choose':{
      const {question,choice}=action
      if(entry.checked||![0,1,2].includes(question)||![0,1,2].includes(choice))return s
      entry.choices=entry.choices.map((n,i)=>i===question?choice:n)
      break
    }
    case 'notes':
    case 'reply':
      if(action.text.length>(action.type==='notes'?noteLimit:replyLimit))return s
      entry[action.type]=action.text
      break
    case 'text':
      if(entry.checked||entry.withText)return s
      entry.withText=true
      break
    case 'check':{
      if(entry.checked||!completeChoices(entry.choices))return s
      const day=localDay(now)
      if(entry.day!==day)source=record(s,now)
      entry.checked=true
      entry.day=day
      const score=scoreRadio(b,entry)
      entry.best=Math.max(score,entry.best??0)
      if(!entry.withText)entry.unaided=Math.max(score,entry.unaided??0)
      break
    }
    case 'retry':
      if(!entry.checked)return s
      entry.choices=[-1,-1,-1]
      entry.withText=false
      entry.checked=false
      break
  }
  return {...source,radio:{...source.radio,[b.id]:entry}}
}

export function radioPrompt(b:Broadcast,reply:string){
  return [
    'Diskutiere mit mir diesen Hörbeitrag auf Deutsch. Stelle jeweils nur eine Frage. Korrigiere zuerst bei Bedarf meine Formulierung, dann frage nach meiner Begründung.',
    b.title,b.intro,
    b.turns.map((text,i)=>b.speakers[i%2]+' – '+text).join('\n\n'),
    b.task,reply.trim()?'Meine Meinung\n'+reply.trim():'',
  ].filter(Boolean).join('\n\n')
}

export function clockLabel(time:number){
  const n=Number.isFinite(time)?Math.max(0,Math.floor(time)):0
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}

export function currentTurn(points:number[],time:number){
  return Math.max(0,Math.min(points.length-2,points.filter(t=>time>=t).length-1))
}
