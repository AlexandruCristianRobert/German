import type { State } from './learning'
import { localDay, record } from './learning'

export type Line={text:string;goal:string;hint:string;tip:string}
export type Dialog={
  lesson:string
  title:string
  scene:string
  roles:[string,string]
  lines:[Line,Line,Line,Line,Line,Line]
}
export type Role=0|1
export type Response={index:number;text:string;confident:boolean}

export const fileName=(id:string,index:number)=>id+'-dialog-'+index+'.mp3'
export const roleKey=(id:string,role:Role)=>id+'/'+role
export function finishDialog(s:State,dialog:Dialog,role:Role,answers:Response[],now=new Date()):State{
  if(answers.length!==3||![0,1,2].every(i=>answers[i]?.index===i*2+role&&typeof answers[i].confident==='boolean'))return s
  const key=roleKey(dialog.lesson,role)
  const day=localDay(now)
  const confident=answers.filter(a=>a.confident).length
  const prior=s.dialogs?.[key]
  const today=prior?.day===day
  const next=today?s:record(s,now)
  return {...next,dialogs:{...s.dialogs,[key]:{day,confident:today?Math.max(prior.confident,confident):confident}}}
}
