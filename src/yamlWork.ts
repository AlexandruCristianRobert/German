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

// Apply a two-space edit to every touched line, excluding a trailing selection
// boundary at the start of the next line. Keep the affected text selected.
export function indent(text:string,start:number,end:number,outdent:boolean){
  const first=text.slice(0,start).lastIndexOf('\n')+1
  const stop=end>start&&text[end-1]==='\n'?end-1:end
  const next=text.indexOf('\n',stop)
  const after=next===-1?text.length:next
  const block=text.slice(first,after).split('\n')
  const rows=block.map(row=>outdent?row.replace(/^ {1,2}/,''):'  '+row)
  const updated=rows.join('\n')
  const source=text.slice(0,first)+updated+text.slice(after)
  if(source.length>yamlLimit)return
  const cursor=Math.max(first,start+rows[0].length-block[0].length)
  const lastStart=first+updated.length-rows[rows.length-1].length
  return {source,start:cursor,end:Math.max(cursor,lastStart,stop+source.length-text.length)}
}

export function lineRange(source:string,line:number){
  const parts=source.split('\n')
  const index=Math.max(0,Math.min(parts.length-1,line-1))
  const start=parts.slice(0,index).reduce((n,row)=>n+row.length+1,0)
  return {start,end:start+parts[index].length}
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
