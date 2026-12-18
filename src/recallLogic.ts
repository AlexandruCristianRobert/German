import type { Card } from './content'
import { markPlan } from './planState'
import { recallAlltag } from './content/recallAlltag'
import { recallCode } from './content/recallCode'
import { recallAzure } from './content/recallAzure'
import { localDay, record, schedule, type State } from './learning'

export const contexts={...recallAlltag,...recallCode,...recallAzure}
export function question(card:Card){
  const [sentence,note]=contexts[card.lesson.id][card.index]
  const parts=sentence.split(/\[([^[\]]+)\]/u)
  const answers=parts.filter((_,i)=>i%2===1)
  const clue=parts.map((v,i)=>i%2===1?' Lücke '+((i+1)/2)+' ':v).join('')
  return {parts,answers,clue,note,sentence:parts.join('')}
}

const clean=(value:string)=>value.normalize('NFC').trim().replace(/\s+/gu,' ').replace(/[\u2010\u2011]/gu,'-')
const ascii=(value:string)=>value.replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue').replaceAll('ß','ss')
export function compare(value:string,expected:string){
  const text=clean(value),answer=clean(expected)
  if(text===answer)return ''
  if(!text)return 'Ergänze die Lücke.'
  const input=text.toLocaleLowerCase('de')
  const target=answer.toLocaleLowerCase('de')
  if(input===target)return 'Prüfe Groß- und Kleinschreibung.'
  if(ascii(input)===ascii(target))return 'Prüfe Umlaute und ß. Du kannst die Sonderzeichen unten einsetzen.'
  if(input.replace(/[.?!,]+$/,'')===target)return 'Schreibe nur den Ausdruck, ohne Satzzeichen.'
  const words=answer.split(' ').length
  if(text.split(' ').length!==words)return words===1?'Gesucht ist ein Wort.':'Gesucht sind '+words+' Wörter.'
  if(target.length>3&&target.slice(0,3)===input.slice(0,3))return 'Der Anfang stimmt. Prüfe die Endung und die Wortform.'
  return 'Gesucht ist der Ausdruck aus der Karte. Prüfe, wie er in diesen Satz passt.'
}

export function recallBatch(cards:Card[],state:State,now:number,skip:Card[]=[]){
  const eligible=cards.filter(c=>!skip.includes(c))
  const due=(c:Card)=>state.reviews[c.id]?.due??Infinity
  const queue=eligible.filter(c=>due(c)<=now).sort((a,b)=>due(a)-due(b))
  const fresh=eligible.filter(c=>!state.recall?.[c.id]&&due(c)>now)
  const early=eligible.filter(c=>state.recall?.[c.id]&&due(c)>now).sort((a,b)=>due(a)-due(b))
  // For a mixed selection, alternate paths without disturbing review priority.
  const groups=new Map<string,Card[]>()
  for(const card of fresh){
    const group=groups.get(card.lesson.track)??[]
    group.push(card)
    groups.set(card.lesson.track,group)
  }
  for(let i=0;i<fresh.length&&queue.length<6;i++){
    for(const group of groups.values())if(group[i])queue.push(group[i])
  }
  return [...queue,...early].slice(0,6)
}

export function completeRecall(state:State,id:string,independent:boolean,now=new Date(),attempted=true){
  const time=now.getTime()
  const day=localDay(now)
  const previous=state.recall?.[id]
  const once=previous?.day===day
  // Immediate retries are for learning. Keep the ten-minute review and its original deadline.
  const pending=state.reviews[id]?.level===0&&state.reviews[id]?.due>time
  const updated=pending?state:schedule(state,id,independent?'good':'again',time)
  if(!attempted)return updated
  // A correct answer copied immediately after a lapse is still rehearsal.
  // Wait for the short review before recording an independent retrieval.
  const confident=independent&&!pending
  const marked=markPlan(updated,'recall',id,confident,day)
  if(once&&pending&&!previous.independent)return marked
  const counted=once?marked:record(marked,now)
  return {...counted,recall:{...counted.recall,[id]:{day,independent:confident}}}
}
