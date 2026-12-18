import type { Track } from './types'

export const ownLimits={cards:300,term:100,meaning:220,example:900,gap:100}
export type OwnDraft={
  term:string
  meaning:string
  example:string
  gap:string
  track:Track
  origin?:string
}
export type OwnCard=OwnDraft & {
  id:string
  review?:{level:number;due:number}
  day?:string
  retryAfter?:number
}
export function blankDraft(track:Track='alltag'):OwnDraft{
  return {term:'',meaning:'',example:'',gap:'',track}
}
