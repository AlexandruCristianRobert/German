import { indent as indentBlock } from './codeTools'
export { lineRange } from './codeTools'
import { localDay, record, type State } from './learning'
import { answerLimit, yamlLimit, type YamlTask } from './yamlTypes'

export function savePipeline(s:State,task:YamlTask,text:string):State{
  if(text.length>yamlLimit)return s
  return {...s,yaml:{...s.yaml,[task.id]:{...s.yaml?.[task.id],source:text}}}
}

export function saveExplanation(s:State,task:YamlTask,text:string):State{
  const prior=s.yaml?.[task.id]
  if(!prior||text.length>answerLimit)return s
  return {...s,yaml:{...s.yaml,[task.id]:{...prior,comment:text}}}
}

export function creditPipeline(s:State,task:YamlTask,checked:string,order:number[],date=new Date()):State{
  const prior=s.yaml?.[task.id]
  const day=localDay(date)
  if(!prior||prior.day===day||prior.source!==checked||order.length!==task.german.parts.length||
    !task.german.parts.every((_,i)=>order[i]===i))return s
  return {...record(s,date),yaml:{...s.yaml,[task.id]:{...prior,day}}}
}

export function indent(text:string,start:number,end:number,outdent:boolean){
  return indentBlock(text,start,end,outdent,yamlLimit)
}

export function scramble(parts:string[],random=Math.random){
  const indices=parts.map((_,i)=>i)
  for(let i=indices.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[indices[i],indices[j]]=[indices[j],indices[i]]
  }
  if(indices.every((index,i)=>index===i))indices.reverse()
  return indices
}
