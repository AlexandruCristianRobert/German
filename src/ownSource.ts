import type { Track } from './types'
import { blankDraft, type OwnDraft } from './ownTypes'

export function fromPassage(track:Track,origin:string,text:string,term='',meaning=''):OwnDraft{
  // Preserve the passage for manual selection. An existing dictionary entry
  // can start with just the sentence that contains the highlighted expression.
  let example=text
  if(term&&typeof Intl.Segmenter==='function'){
    const sentences=new Intl.Segmenter('de',{granularity:'sentence'})
    const line=Array.from(sentences.segment(text)).find(s=>s.segment.includes(term))
    if(line)example=line.segment.trim()
  }
  return {...blankDraft(track),origin,term,meaning,example,gap:term&&example.includes(term)?term:''}
}

export function searchOwn(text:string){
  return text.toLocaleLowerCase('de').normalize('NFC').trim().replace(/\s+/gu,' ')
    .replaceAll('ß','ss').replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue')
}

export function nextName(review:{due:number}|undefined,now:number){
  if(!review)return 'Neu'
  if(review.due<=now)return 'Fällig'
  if(review.due-now<=60*60000)return 'In '+Math.ceil((review.due-now)/60000)+' Min.'
  const date=new Date(review.due)
  return date.toLocaleDateString('de-DE',{day:'numeric',month:'short'})+' · '+
    date.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})
}
