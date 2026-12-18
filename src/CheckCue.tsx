import { checkItems } from './check'

export default function CheckCue({target}:{target:string}){
  const item=checkItems.find(q=>q.target.join('/')===target)
  if(!item)return null
  return <section className="soft"><strong>{item.title}</strong><p>{item.cue}</p></section>
}
