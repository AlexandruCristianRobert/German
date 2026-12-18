import { incidents } from './content/incidents'
import { blocker, draftFor } from './incidentLogic'
import type { JsId } from './jsTypes'
import { deck } from './content'
import type { State } from './learning'
import { practiceIndex, type PracticeItem, type PracticeKind } from './practiceIndex'
import type { Track } from './types'

export const formats:Record<PracticeKind,string>={
  lesen:'Lesestudio',
  workshop:'Code-Werkstatt',
  yaml:'YAML-Werkstatt',
  radio:'Hörstudio',
  vortrag:'Kurzvortrag',
  einsatz:'Störungsanalyse',
  js:'JavaScript-Labor',
  git:'Git-Labor',
  dialog:'Dialogtraining',
  syntax:'Satzbau',
  grammatik:'Fehlersuche',
  writing:'Schreiben',
  shadow:'Sprechtraining',
  dictation:'Diktat',
  context:'Wörter im Satz',
  sql:'SQL-Labor',
  pipelines:'Pipeline-Labor',
}
export const kinds=Object.keys(formats) as PracticeKind[]
const hints:Record<PracticeKind,string>={
  vortrag:'speaking presentation talk',
  radio:'listening podcast Hörbeleg',
  einsatz:'incident response handover monitoring troubleshooting Diagnose',
  js:'Entwicklung debug programmieren JavaScript Aufgaben',
  git:'version control Simulation staging',
  grammatik:'grammar error correction verbessern',
  lesen:'Kurzfassung reading',workshop:'programming debug reparieren',yaml:'bearbeiten',
  dialog:'hören Unterhaltung conversation',syntax:'Wortfolge grammar',writing:'writing',
  shadow:'pronunciation speaking',dictation:'listening dictation',
  context:'vocabulary',sql:'query',pipelines:'simulieren',
}

export type Filters={
  query:string
  track:Track|''
  kind:PracticeKind|''
  pinnedOnly:boolean
}
export const clearFilters:Filters={query:'',track:'',kind:'',pinnedOnly:false}

function normalize(text:string){
  return text.toLocaleLowerCase('de').normalize('NFC').replaceAll('ß','ss')
    .replace(/\baz[\s\u2010-\u2015-]*400\b/g,'az400')
    .replace(/\bkonjunktiv\s*(?:ii|2)\b/g,'konjunktiv2')
    .replace(/\bkonjunktiv\s*(?:i|1)\b/g,'konjunktiv1')
    .replace(/\bcicd\b/g,'ci cd')
    .replace(/[\u2010-\u2015-]/g,'').replace(/[,.:;!?()«»„“”"/_\s]+/gu,' ').trim()
}

function indexText(text:string){
  const clean=normalize(text)
  const expanded=clean.replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue')
  return expanded===clean?clean:[clean,expanded,clean.normalize('NFD').replace(/\p{M}/gu,'')].join(' ')
}

const docs=practiceIndex.map(item=>({
  item,
  title:indexText(item.title),
  format:indexText(formats[item.kind]),
  other:indexText(item.keywords+' '+hints[item.kind]),
}))

// Match abbreviations such as CI, C# and PR as whole tokens. For Git include
// GitHub but avoid unrelated matches such as 'digital'.
function matches(text:string,word:string){
  if(word==='git')return (' '+text).includes(' git')
  return word.length<3||word==='net'?(' '+text+' ').includes(' '+word+' '):text.includes(word)
}

// Interleave tracks within each activity so an unfiltered page offers different
// ways to practice before repeating a format.
function interleave(list:PracticeItem[]){
  const buckets=new Map<PracticeKind, PracticeItem[]>(kinds.map(k=>[k,[]]))
  for(const entry of list)buckets.get(entry.kind)!.push(entry)
  const varied=[...buckets.values()].map(group=>{
    const counts={alltag:0,code:0,azure:0}
    return group.map(item=>({item,n:counts[item.track]++})).sort((a,b)=>a.n-b.n)
  })
  const results:PracticeItem[]=[]
  for(let i=0;results.length<list.length;i++){
    for(const entries of varied)if(entries[i])results.push(entries[i].item)
  }
  return results
}

export function searchPractice(filters:Filters,pinned:string[]=[]){
  const words=normalize(filters.query).split(' ').filter(Boolean)
  const ranked:{item:PracticeItem;score:number}[]=[]
  for(const {item,title,format,other} of docs){
    if(filters.track&&item.track!==filters.track||filters.kind&&item.kind!==filters.kind||
      filters.pinnedOnly&&!pinned.includes(item.id))continue
    let score=0
    for(const token of words){
      if(matches(title,token))score+=6
      else if(matches(format,token))score+=4
      else if(matches(other,token))score+=1
      else {score=-1;break}
    }
    if(score>=0)ranked.push({item,score})
  }
  if(filters.pinnedOnly)return ranked.map(r=>r.item).sort((a,b)=>pinned.indexOf(a.id)-pinned.indexOf(b.id))
  const levels=new Set(ranked.map(r=>r.score))
  return [...levels].sort((a,b)=>b-a).flatMap(n=>interleave(ranked.filter(r=>r.score===n).map(r=>r.item)))
}

export function practiceStatus(s:State,item:PracticeItem,now:number){
  const id=item.id.split(':')[1]
  switch(item.kind){
    case 'einsatz': {
      const task=incidents.find(t=>t.id===id)
      if(!task||!s.incidents?.[task.id])return ''
      const draft=draftFor(s,task)
      return draft.day&&draft.stage===4&&!blocker(task,draft)?'Geübt':'Schritt '+(draft.stage+1)+'/5'
    }
    case 'grammatik':
    case 'shadow':
    case 'syntax': {
      const review=s[item.kind]?.[id]
      return review?(review.due<=now?'Fällig':'Geübt'):''
    }
    case 'vortrag': {
      const log=s.talks?.[id]
      return log?.last?'Geübt':log?'Stichpunkte':''
    }
    case 'radio': {
      const log=s.radio?.[id]
      return log?.checked?'Bestwert '+log.best+'/3':log?'Begonnen':''
    }
    case 'lesen': {
      const log=s.reader?.[id]
      if(log?.responses.length===3)return log.writingDay?'Abgeschlossen':log.draft.trim()?'Entwurf':'Gelesen'
      return log?.readDay?'Wiederholen':log?.responses.length?'Begonnen':''
    }
    case 'writing':
      return s.missed[id+'/writing']?'Noch einmal':s.done[id+'/writing']?'Geübt':s.drafts[id]?.trim()?'Entwurf':''
    case 'js': {
      const draft=s.javascript?.[id as JsId]
      return draft?.day?'Schon gelöst':draft?'Bearbeitet':''
    }
    case 'sql':
    case 'git':
    case 'yaml': {
      const draft=s[item.kind]?.[id]
      return draft?.day?'Schon gelöst':draft?'Bearbeitet':''
    }
    case 'dialog': {
      const count=[0,1].filter(n=>s.dialogs?.[id+'/'+n]).length
      return count===2?'Beide Rollen':count?'Eine Rolle':''
    }
    case 'context': {
      const cards=deck.filter(c=>c.lesson.id===id)
      const due=cards.filter(c=>s.reviews[c.id]?.due<=now).length
      const seen=cards.filter(c=>s.recall?.[c.id]).length
      return due?due+' fällig':seen?seen+' von '+cards.length:''
    }
    default:return ''
  }
}
