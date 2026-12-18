export const radioLessons={
  markt:'alltag-01',nachtbus:'alltag-04',leihraum:'alltag-12',
  paararbeit:'code-01',wartezeit:'code-07',namen:'code-10',
  prueflauf:'azure-05',dienstplan:'azure-08',fehlalarm:'azure-14',
} as const
export type RadioId=keyof typeof radioLessons
export const radioIds=Object.keys(radioLessons) as RadioId[]
export const radioFile=(id:RadioId)=>'radio-'+id+'.mp3'
export const relatedRadio=(lesson:string)=>radioIds.find(id=>radioLessons[id]===lesson)
export type RadioQuestion={
  prompt:string
  options:[string,string,string]
  correct:number
  turn:number
  why:string
}
export type Broadcast={
  id:RadioId
  title:string
  intro:string
  speakers:[string,string]
  turns:[string,string,string,string,string,string]
  questions:[RadioQuestion,RadioQuestion,RadioQuestion]
  task:string
  model:string
}
export type RadioTiming={points:number[];wave:number[]}
export type RadioLog={
  notes:string
  reply:string
  choices:number[]
  withText:boolean
  checked:boolean
  day?:string
  best?:number
  unaided?:number
}
export const noteLimit=900
export const replyLimit=1200
