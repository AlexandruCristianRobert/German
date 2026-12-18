import type { Track } from './types'

export type CheckQuestion={
  prompt:string
  choices:[string,string,string]
  correct:number
  paragraph:number
  quote:string
  why:string
}
export type Expression={phrase:string;meaning:string;en:string}
export type Article={
  id:string
  track:Track
  title:string
  genre:string
  teaser:string
  paragraphs:[string,string,string,string,string]
  words:Expression[]
  questions:[CheckQuestion,CheckQuestion,CheckQuestion]
  writing:{task:string;checks:[string,string,string];model:string}
}

export const articleIds=['hof','reparatur','nachtzug','suche','barrierefrei','datenimport','freigabe','paket','messwerte']
export const articleClip=(id:string,index:number)=>'lese-'+id+'-'+index+'.mp3'
export const summaryLimit=1800
export type ReaderReply={choice:number;paragraph:number}
export type ReadingLog={
  responses:ReaderReply[]
  pinned:number[]
  draft:string
  best?:number
  readDay?:string
  writingDay?:string
}
