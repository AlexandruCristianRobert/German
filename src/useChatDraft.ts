import { useLayoutEffect, useState } from 'react'

type Draft={text:string;overflow:string;handoff:boolean;interrupted:boolean}
type Stack={current?:Draft;older:Draft[]}

// Never put unsent writing or transcribed speech in storage, history or a
// URL. Only a same-tab return to this exact conversation can restore it.
const parked=new Map<string,Stack>()
window.addEventListener('pagehide',()=>parked.clear())

export function useChatDraft(id:string,transfer:()=>string,dialog:boolean){
  const [seed]=useState(()=>{
    const fresh=transfer()
    const {current,older}=parked.get(id)??{older:[]}
    if(!fresh)return {initial:current,recovered:current,older}
    const keep=current&&(current.text!==fresh||current.overflow||current.interrupted)
    return {
      initial:{text:fresh,overflow:'',handoff:dialog,interrupted:false},recovered:undefined,
      older:keep?[current,...older]:older,
    }
  })
  const [text,change]=useState(seed.initial?.text??'')
  const [overflow,extra]=useState(seed.initial?.overflow??'')
  const [handoff,labelDraft]=useState(!!seed.initial?.handoff)
  const [pending,wait]=useState('')
  const [older,setOlder]=useState(seed.older)
  const [recovered,recover]=useState(seed.recovered)
  const prior=older[0]
  const restored=recovered&&!pending&&recovered.text===text&&recovered.overflow===overflow?recovered:undefined

  // Keep the map current as React commits, before an alias of the same
  // conversation can mount and read it. Sending never restores itself.
  useLayoutEffect(()=>{
    const current=pending||text.trim()||overflow?{
      text:pending||text,overflow,handoff,interrupted:!!pending||!!restored?.interrupted,
    }:undefined
    if(current||older.length)parked.set(id,{current,older})
    else parked.delete(id)
    if(recovered&&!restored)recover(undefined)
  },[id,text,pending,overflow,handoff,older,recovered,restored])

  return {
    text,change,overflow,extra,handoff,labelDraft,pending,wait,restored,prior,priorCount:older.length,
    discardOnLeave:()=>{parked.delete(id)},
    clearPrior:()=>setOlder(list=>list.slice(1)),
    restorePrior:()=>{
      if(!prior)return
      change(prior.text)
      extra(prior.overflow)
      labelDraft(prior.handoff)
      recover(prior)
      setOlder(list=>list.slice(1))
    },
  }
}
