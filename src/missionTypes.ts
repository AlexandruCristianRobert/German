import type { Track } from './types'

export type Mission={
  id:string
  track:Track
  title:string
  role:string
  address:'du'|'Sie'
  situation:string
  opening:string
  turn:string
  goals:[string,string,string]
  starters:[string,string,string]
}

export type Message={role:'user'|'assistant';text:string}
export type Assessment={
  status:'met'|'partial'|'open'
  quote:string
  tip:string
}
export type Debrief={
  goals:Assessment[]
  strength:string
  language:string
  challenge:string
  rounds:number
}
