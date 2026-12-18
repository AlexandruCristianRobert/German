import type { Track } from './types'

export type CourseMode = Track | 'mix'
export interface CourseStep {
  path:string
  title:string
  tip:string
}
export interface Chapter {
  id:string
  title:string
  goal:string
  phrase:string
  steps:[CourseStep,CourseStep,CourseStep,CourseStep]
}

export interface CoursePosition {
  mode:CourseMode
  chapter:string
  index:number
}

export const sentenceLimit=420
export const isMode=(value:unknown):value is CourseMode=>
  value==='mix'||value==='alltag'||value==='code'||value==='azure'
export const isChapter=(s:string)=>/^(alltag|code|azure)-[1-6]$/.test(s)
export const chapterTrack=(id:string)=>id.split('-')[0] as Track
export function validPosition(value:unknown){
  const pos=value as CoursePosition
  return !!pos&&typeof pos.chapter==='string'&&isChapter(pos.chapter)&&isMode(pos.mode)&&
    (pos.mode==='mix'||pos.mode===chapterTrack(pos.chapter))&&Number.isInteger(pos.index)&&
    pos.index>=0&&pos.index<4&&Object.keys(pos).length===3
}
