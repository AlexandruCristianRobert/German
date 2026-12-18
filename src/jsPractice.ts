import { jsLimits, type JsDraft, type JsTask } from './jsTypes'
import { accepted, localDay, normalize, record, type State } from './learning'

// Keep a stable token for a task's first edit, before it has a persisted draft.
const fresh=new WeakMap<JsTask,JsDraft>()
export function draftFor(s:State,task:JsTask):JsDraft {
  const saved=s.javascript?.[task.id]
  if(saved)return saved
  let draft=fresh.get(task)
  if(!draft){
    draft=Object.freeze({source:task.starter,note:'',gap:''})
    fresh.set(task,draft)
  }
  return draft
}

type Edit=Partial<Pick<JsDraft,'source'|'note'|'gap'>>
export function updateJs(s:State,task:JsTask,previous:JsDraft,patch:Edit):State {
  if(draftFor(s,task)!==previous)return s
  const draft={...previous}
  let changed=false
  for(const key of ['source','note','gap'] as const){
    if(!Object.hasOwn(patch,key))continue
    const text=patch[key]
    if(typeof text!=='string'||text.length>jsLimits[key])return s
    const value=key==='source'?text.replace(/\r\n?/gu,'\n'):text
    if(previous[key]!==value){draft[key]=value;changed=true}
  }
  // The credit date is historical. Test results are never persisted or inferred from it.
  return changed?{...s,javascript:{...s.javascript,[task.id]:draft}}:s
}

const words=(text:string)=>text.match(/\p{L}[\p{L}\p{M}]*(?:[-‑’']\p{L}[\p{L}\p{M}]*)*/gu)??[]
export const wordCount=(text:string)=>words(text).length
const wording=(text:string)=>words(normalize(text).replaceAll('ß','ss')).join(' ')

export function noteProblem(task:JsTask,note:string):string {
  const text=wording(note)
  if(text&&text===wording(task.language.model))return 'Das ist die Beispielantwort. Erkläre die Änderung in eigenen Worten.'
  if(text&&text===wording(task.language.starter))return 'Ergänze den Satzanfang mit deiner eigenen Erklärung.'
  if(wordCount(note)<12)return 'Schreibe mindestens 12 Wörter.'
  return ''
}

// The parent supplies the live test result for this source. A stale event
// cannot credit a different editor revision, including one from another tab.
export function creditJs(s:State,task:JsTask,previous:JsDraft,passed:boolean,checks:readonly boolean[],now=new Date()):State {
  const day=localDay(now)
  if(!passed||draftFor(s,task)!==previous||previous.day===day||
    checks.length!==2||checks[0]!==true||checks[1]!==true||
    !accepted(previous.gap,task.language.answers)||noteProblem(task,previous.note))return s
  return {...record(s,now),javascript:{...s.javascript,[task.id]:{...previous,day}}}
}

function clip(text:string,limit:number) {
  if(text.length<=limit)return text
  return text.slice(0,limit-1).replace(/[\uD800-\uDBFF]$/u,'')+'…'
}

export function jsPrompt(task:JsTask,draft:JsDraft):string {
  const code=clip(draft.source,jsLimits.source)
  const note=clip(draft.note.trim(),jsLimits.note)
  const intro=[
    'Übe mit mir ein Gespräch über JavaScript auf Deutsch. Lies meinen Code als Text, ohne ihn auszuführen.',
    note?'Verbessere bei Bedarf meine Nachricht und stelle mir eine fachliche Rückfrage.':
      'Stelle mir eine kurze Rückfrage, ohne die Lösung vorwegzunehmen. Korrigiere auch mein Deutsch.',
  ].join(' ')
  const work=[code.trim()?'Mein Code\n'+code:'',note?'Meine Nachricht\n'+note:''].filter(Boolean).join('\n\n')
  const context=clip('Meine Programmieraufgabe\n'+task.mission+'\n\nMeine Schreibaufgabe\n'+task.language.task,5000-intro.length-work.length-4)
  return [intro,context,work].filter(Boolean).join('\n\n')
}
