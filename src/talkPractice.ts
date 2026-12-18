import { localDay, record, type State } from './learning'
import { cueLimit, talkIds, validTalkLog, type TalkLog, type TalkResult } from './talkLog'
import { talks, findTalk } from './content/talks'

const blank:TalkLog={notes:['','','','']}
export const currentTalk=(s:State,id:string)=>s.talks?.[id]??blank

export function chooseTalk(s:State,slug?:string) {
  const track=slug??s.focus
  const pool=talks.filter(t=>t.track===track)
  const list=pool.length?pool:talks
  const selected=findTalk(slug)??list.find(t=>!s.talks?.[t.id]?.last)
  if(selected)return selected
  return [...list].sort((a,b)=>{
    const x=s.talks![a.id].last!,y=s.talks![b.id].last!
    return Number(x.marks.every(Boolean))-Number(y.marks.every(Boolean))||x.day.localeCompare(y.day)
  })[0]
}

export function outline(s:State,id:string,i:number,note:string):State {
  if(!talkIds.includes(id)||!Number.isInteger(i)||i<0||i>3||note.length>cueLimit)return s
  const current=currentTalk(s,id)
  if(current.notes[i]===note)return s
  const notes=[...current.notes]
  notes[i]=note
  const updated={...s.talks,[id]:{...current,notes}}
  if(!current.last&&notes.every(n=>!n))delete updated[id]
  return {...s,talks:updated}
}

export function finishTalk(s:State,id:string,attempt:Omit<TalkResult,'day'>,now=new Date()):State {
  const current=currentTalk(s,id)
  const day=localDay(now)
  const last={...attempt,day}
  const entry={...current,last}
  if(!talkIds.includes(id)||!validTalkLog(entry,d=>d===day))return s
  return {...(current.last?.day===day?s:record(s,now)),talks:{...s.talks,[id]:entry}}
}

export const criteria=[
  ['Aufbau','Ich habe die Situation erklärt und zu einer klaren Empfehlung geführt.',
    'Eröffne mit der Entscheidung, um die es geht. Schließe mit einem konkreten ersten Schritt.'],
  ['Begründung','Ich habe zwei Möglichkeiten abgewogen und ein konkretes Beispiel genannt.',
    'Stell zwei Möglichkeiten mit „einerseits“ und „andererseits“ gegenüber. Mach eine Folge an einem Beispiel sichtbar.'],
  ['Ausdruck','Ich konnte weitgehend frei sprechen und meine Gedanken verständlich verbinden.',
    'Wähle drei Stichwörter und verbinde sie beim Sprechen mit „obwohl“, „deshalb“ oder „dennoch“.'],
  ['Rückfrage','Ich habe die Frage direkt beantwortet und meine Antwort begründet.',
    'Greif das Anliegen zuerst auf. Nenne dann einen Grund oder eine Bedingung, unter der sich deine Empfehlung ändern würde.'],
]

export function advice(marks:boolean[]){
  const focus=criteria[marks.indexOf(false)]
  return focus?focus[0]+' · '+focus[2]:'Stell dich auf ein anderes Publikum ein und erkläre denselben Vorschlag ohne Notizen.'
}

export const talkClip=(id:string,part:'model'|'ask'|'reply',i?:number)=>
  'talk-'+id+'-'+part+(i===undefined?'':'-'+i)
