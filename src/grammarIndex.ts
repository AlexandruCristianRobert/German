import type { Track } from './types'

export type GrammarDrill={
  id:string
  title:string
  parts:string[]
  wrong:number
  fix:string[]
  cue:string
  why:string
  transfer:string
  task:string
  answer:string[]
}

export const grammarTopics={
  relativ:'Relativsätze',
  praep:'Verben mit Präpositionen',
  endung:'Adjektivendungen',
  satz:'Satzstellung',
  konjunktiv:'Konjunktiv II',
  passiv:'Passiv',
  infinitiv:'Infinitiv mit zu',
  bezug:'Pronominaladverbien',
}
export type GrammarTopic=keyof typeof grammarTopics
export const topicKeys=Object.keys(grammarTopics) as GrammarTopic[]
const paths:Track[]=['alltag','code','azure']
// Keep the review and backup keys independent of the lazy exercise bank.
// Alternate domains and patterns when a learner chooses mixed practice.
export const grammarIndex=[1,2].flatMap(n=>paths.flatMap((_,i)=>topicKeys.map((topic,j)=>{
  const track=paths[(i+j+n-1)%paths.length]
  return {id:track+'-'+topic+'-'+n,track,topic}
})))
export const grammarInfo=(id:string)=>grammarIndex.find(g=>g.id===id)
