import { checkItems, results } from './check'
import { localDay, record, type State } from './learning'

export type Diagnostic = NonNullable<State['check']>

// Save confirmed choices only. Retakes keep the previous assessment until
// completion and do not award a second point on the same local day.
export function confirmChoice(state:State, previous:number[], answer:number, now=new Date()):State {
  const draft=state.checkDraft??[]
  if((state.check&&!state.checkDraft)||draft.length!==previous.length||
    draft.some((v,i)=>v!==previous[i])||![0,1,2].includes(answer))return state
  const answers=[...draft,answer]
  if(answers.length<checkItems.length)return {...state,checkDraft:answers}
  const day=localDay(now)
  const updated=state.check?.day===day?state:record(state,now)
  const result={...updated,check:{...state.check,day,answers,withText:state.checkDraftText}}
  delete result.checkDraftText
  delete result.checkDraft
  return result
}

export function readAlong(state:State, number:number):State {
  if(!state.checkDraft||state.checkDraft.length+1!==number||!checkItems[number-1]?.audio||
    state.checkDraftText?.includes(number))return state
  return {...state,checkDraftText:[...state.checkDraftText??[],number]}
}

export function markExample(state:State, number:number, action:'help'|'solved'|'assisted', now=new Date()):State {
  const check=state.check
  if(!check||!Number.isInteger(number)||!checkItems[number-1])return state
  const prior=check.practice?.[number]
  const day=localDay(now)
  const sameDay=prior?.day===day
  if(sameDay&&(prior.mark!=='help'||action==='help'))return state
  const mark=action==='help'?'help':sameDay||action==='assisted'?'supported':'independent'
  return {...(action==='help'?state:record(state,now)),check:{...check,practice:{
    ...check.practice,[number]:{day,mark},
  }}}
}

export function examples(check:Diagnostic, day:string) {
  const {areas,mistakes}=results(check.answers)
  return checkItems.map((item,i)=>{
    const number=i+1
    const entry=check.practice?.[number]
    const open=!entry||entry.mark==='help'||(entry.mark==='supported'&&entry.day!==day)
    return {item,number,entry,open,missed:mistakes.includes(item),score:areas.find(a=>a.area===item.area)!.ok}
  }).sort((a,b)=>Number(b.open)-Number(a.open)||Number(b.missed)-Number(a.missed)||a.score-b.score)
}
