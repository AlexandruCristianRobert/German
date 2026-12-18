import type { GrammarItem } from './content/grammar'
import { grammarIndex, grammarInfo, type GrammarTopic } from './grammarIndex'
import { localDay, nextReview, normalize, record, type State } from './learning'
import { markPlan } from './planState'

export type Phase='find'|'correct'|'apply'
export const steps:Phase[]=['find','correct','apply']
export const independent=(help:Phase[])=>steps.filter(phase=>!help.includes(phase)).length

export function matchForm(value:string,options:string[]){
  const text=value.normalize('NFC').trim().replace(/\s+/gu,' ').replace(/[.!?]$/u,'').trimEnd()
  return options.find(v=>v===text)
}

export function spellingTip(value:string,options:string[]){
  const text=normalize(value).replace(/[.!?]$/u,'').trimEnd()
  const choices=options.map(normalize)
  if(choices.includes(text))return 'Die Form stimmt. Achte noch auf die Groß- und Kleinschreibung.'
  const joined=(s:string)=>s.replaceAll(' ','')
  const simple=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ß','ss')
  if(choices.some(v=>joined(v)===joined(text)))return 'Prüfe, welche Teile du zusammenschreiben musst.'
  if(choices.some(v=>simple(v)===simple(text)))return 'Prüfe die Umlaute und den Unterschied zwischen „ss“ und „ß“.'
  const counts=choices.map(v=>v.split(' ').length)
  const words=text.split(' ').length
  if(words<Math.min(...counts))return 'Hier fehlt noch ein Teil. Setze die ganze Wortgruppe ein.'
  if(words>Math.max(...counts))return 'Das sind zu viele Wörter. Schreibe nur den gesuchten Teil.'
  return 'Das passt noch nicht zur Aufgabe. Lies den Hinweis zur Form oder öffne den Tipp zur Regel.'
}

export function corrected(drill:GrammarItem,form=drill.fix[0]){
  return drill.parts.map((part,i)=>i===drill.wrong?form:part).join(' ')
}

export function creditGrammar(s:State,id:string,score:number,now=new Date()):State{
  if(!grammarInfo(id)||!Number.isInteger(score)||score<0||score>3)return s
  const previous=s.grammatik?.[id]
  const day=localDay(now)
  const memory=nextReview(previous,score===3?'good':'again',now.getTime())
  const credited=previous?.day===day?s:record(s,now)
  return markPlan({...credited,grammatik:{...s.grammatik,[id]:{...memory,day,score}}},'grammatik',id,score===3,day)
}

export function grammarList(s:State,time:number,focus:State['focus'],topic?:GrammarTopic,skip?:string){
  const pool=grammarIndex.filter(g=>(focus==='mix'||g.track===focus)&&(!topic||g.topic===topic)&&g.id!==skip)
  const key=(id:string)=>{
    const memory=s.grammatik?.[id]
    if(!memory)return time+.5
    return memory.due
  }
  return pool.sort((a,b)=>key(a.id)-key(b.id))
}

export function grammarStatus(s:State,id:string,time:number){
  const memory=s.grammatik?.[id]
  return !memory?'Neu':memory.due<=time?'Fällig':memory.score===3?'Auf Anhieb':'Geübt'
}

export function tutorExercise(drill:GrammarItem){
  return [
    'Lass uns diese Grammatik im Gespräch üben. Hier sind zwei richtige Beispielsätze.',
    corrected(drill),drill.transfer.replace('___',drill.answer[0]),
    'Stell mir eine neue Frage zum gleichen Thema, sodass ich die Konstruktion selbst verwende. Warte auf meine Antwort und erkläre dann meine Fehler kurz.',
  ].join('\n\n')
}
