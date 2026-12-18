export const talkIds=['platz','tausch','ruhe','lesbar','testen','planung','einfuehrung','alarm','freigabe']
export const cueLimit=140
export type TalkResult={
  day:string
  seconds:number
  reply:number
  question:0|1
  marks:boolean[]
}
export type TalkLog={notes:string[];last?:TalkResult}

export function validTalkLog(value:unknown,validDay:(s:string)=>boolean) {
  const log=value as TalkLog
  if(!log||!Array.isArray(log.notes)||log.notes.length!==4||
    !log.notes.every(n=>typeof n==='string'&&n.length<=cueLimit)||
    !Object.keys(log).every(k=>k==='notes'||k==='last'))return false
  const attempt=log.last
  if(attempt===undefined)return true
  const duration=(n:number,max:number)=>Number.isInteger(n)&&n>=1&&n<=max
  return !!attempt&&Object.keys(attempt).length===5&&validDay(attempt.day)&&
    duration(attempt.seconds,180)&&duration(attempt.reply,45)&&
    (attempt.question===0||attempt.question===1)&&
    Array.isArray(attempt.marks)&&attempt.marks.length===4&&attempt.marks.every(v=>typeof v==='boolean')
}
