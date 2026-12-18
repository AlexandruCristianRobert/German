import { localDay, record, type State } from './learning'
import { articleIds, summaryLimit, type Article, type ReaderReply, type ReadingLog } from './readerTypes'

export const wordCount=(text:string)=>text.normalize('NFC').match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)?.length??0
export const logFor=(s:State,id:string):ReadingLog=>s.reader?.[id]??{draft:'',responses:[],pinned:[]}

function save(s:State,id:string,entry:ReadingLog):State{
  return {...s,reader:{...s.reader,[id]:entry}}
}
export function points(article:Article,responses:ReaderReply[]){
  return responses.reduce((n,r,i)=>n+Number(article.questions[i].correct===r.choice)+
    Number(article.questions[i].paragraph===r.paragraph),0)
}
export function answerReading(s:State,article:Article,index:number,reply:ReaderReply,date=new Date()){
  const entry=logFor(s,article.id)
  if(index!==entry.responses.length||!article.questions[index]?.choices[reply.choice]||
    !Number.isInteger(reply.choice)||!Number.isInteger(reply.paragraph)||!article.paragraphs[reply.paragraph])return s
  const responses=[...entry.responses,reply]
  if(responses.length<article.questions.length)return save(s,article.id,{...entry,responses})
  const readDay=localDay(date)
  const best=Math.max(entry.best??0,points(article,responses))
  return save(entry.readDay===readDay?s:record(s,date),article.id,{...entry,responses,readDay,best})
}

export function resetReading(s:State,id:string){
  const entry=logFor(s,id)
  return entry.responses.length===3?save(s,id,{...entry,responses:[]}):s
}
export function pinReaderWord(s:State,article:Article,index:number){
  const entry=logFor(s,article.id)
  if(!Number.isInteger(index)||!article.words[index])return s
  const pinned=entry.pinned.includes(index)?entry.pinned.filter(i=>i!==index):[...entry.pinned,index]
  return save(s,article.id,{...entry,pinned})
}
export function draftSummary(s:State,id:string,draft:string){
  if(!articleIds.includes(id)||draft.length>summaryLimit)return s
  return save(s,id,{...logFor(s,id),draft})
}
export const fitsSummary=(count:number)=>count>=55&&count<=85
export function finishSummary(s:State,article:Article,draft:string,checks:boolean[],date=new Date()){
  const entry=logFor(s,article.id)
  const writingDay=localDay(date)
  if(entry.writingDay===writingDay||entry.responses.length!==3||!fitsSummary(wordCount(draft))||draft!==entry.draft||
    checks.length!==3||!article.writing.checks.every((_,i)=>checks[i]===true))return s
  return save(record(s,date),article.id,{...entry,writingDay})
}

export function readingPrompt(article:Article,draft?:string){
  const reading=article.title+'\n'+article.paragraphs.join('\n\n')
  if(draft?.trim())return [
    'Prüfe nur meine Kurzfassung am Ende. Gib Feedback zu Inhalt, Register und Grammatik. Ändere nicht den Ausgangstext.',
    'Ausgangstext\n'+reading,
    'Aufgabe\n'+article.writing.task,
    'Kriterien\n'+article.writing.checks.join('\n'),
    'Meine Kurzfassung\n'+draft,
  ].join('\n\n')
  return 'Diskutiere mit mir diesen Text auf Deutsch. Stelle mir zuerst eine offene Frage, bei der ich meine Meinung mit einer Textstelle begründen muss. Warte auf meine Antwort.\n\n'+reading
}
