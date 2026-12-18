import test from 'node:test'
import assert from 'node:assert/strict'
import { checkItems, results } from '../src/check'
import { confirmChoice, examples, markExample } from '../src/checkProgress'
import { suggest } from '../src/dailyPlan'
import { decode, initial, localDay, type State } from '../src/learning'

const now=new Date(2026,11,31,23,59)
const nextDay=new Date(2027,0,1,0,1)
const day=localDay(now)
const answers=checkItems.map(item=>item.answer)
const base={...initial(),check:{answers,day}}
const restore=(s:unknown)=>decode(JSON.stringify(s))

test('the first diagnostic resumes from the confirmed step and stale choices cannot overwrite another tab',()=>{
  let state:State=initial()
  for(const [index,answer] of answers.entries()){
    const prior=answers.slice(0,index)
    state=restore(confirmChoice(state,prior,answer,now))
    assert.equal(confirmChoice(state,prior,(answer+1)%3,now),state)
    if(index<8){
      assert.deepEqual(state.checkDraft,answers.slice(0,index+1))
      assert.equal(state.check,undefined)
      assert.deepEqual(state.days,{})
      const changed=[...state.checkDraft!]
      changed[0]=1
      assert.equal(confirmChoice(state,changed,1,now),state)
    }
  }
  assert.equal(state.checkDraft,undefined)
  assert.deepEqual(state.check,{day,answers})
  assert.equal(state.days[day],1)
  assert.equal(results(state.check!.answers).score,9)
})

test('retakes preserve previous answers until the last step, keep example marks and pay once per local day',()=>{
  let state:State=markExample({...base,days:{[day]:1}},1,'solved',now)
  for(const when of [now,nextDay]){
    const previous=state.check
    state={...state,checkDraft:[]}
    for(let i=0;i<9;i++){
      assert.equal(state.check,previous)
      state=confirmChoice(state,state.checkDraft!,2,when)
    }
    assert.equal(state.checkDraft,undefined)
    assert.equal(state.check?.practice?.[1].mark,'independent')
    assert.deepEqual(state.check?.answers,Array(9).fill(2))
    assert.equal(state.days[day],2)
  }
  assert.equal(state.days[localDay(nextDay)],1)
})

test('hint or missed attempt survives reload, solved examples do not pay twice, independent work is possible tomorrow',()=>{
  let state:State=restore(markExample(base,3,'help',now))
  assert.equal(state.days[day],undefined)
  assert.equal(state.check?.practice?.[3].mark,'help')
  state=restore(markExample(state,3,'solved',now))
  assert.equal(state.days[day],1)
  assert.equal(state.check?.practice?.[3].mark,'supported')
  assert.equal(markExample(state,3,'help',now),state)
  assert.equal(markExample(state,3,'solved',now),state)
  assert.equal(examples(state.check!,day).at(-1)?.number,3)
  assert.ok(examples(state.check!,localDay(nextDay)).every(row=>row.open))
  state=restore(markExample(state,3,'solved',nextDay))
  assert.equal(state.days[localDay(nextDay)],1)
  assert.equal(state.check?.practice?.[3].mark,'independent')
  assert.equal(markExample(state,3,'help',nextDay),state)
  assert.equal(markExample(state,9,'assisted',nextDay).check?.practice?.[9].mark,'supported')
})

test('new examples and daily suggestions prioritize the least secure applicable diagnostic area',()=>{
  const answers=checkItems.map((item,i)=>i===0||item.area==='Ausdruck'?(item.answer+1)%3:item.answer)
  const state={...base,check:{day,answers}}
  const order=examples(state.check,day)
  assert.deepEqual(order.slice(0,4).map(x=>x.number),[2,5,8,1])
  const plan=suggest(state,now,3)
  const chosen=plan.find(item=>item.reason==='check')
  assert.ok(chosen)
  assert.ok(order.slice(0,3).some(q=>q.item.target.join('/')===chosen.id))
  const focused=suggest({...state,focus:'azure'},now,3)
  assert.equal(focused.find(item=>item.reason==='check')?.id,'azure-15/writing')
})

test('old check records load and malformed partial runs and hidden payloads are refused',()=>{
  assert.deepEqual(restore(base),base)
  for(const checkDraft of [null,answers,[-1],[3],['1'],{},[1,2.1]])assert.throws(()=>restore({...base,checkDraft}))
  const good={day,mark:'supported'}
  for(const practice of [null,[],{0:good},{10:good},{1:{...good,secret:true}},{1:{day,mark:'invalid'}},{1:{day:'2026-02-29',mark:'help'}}]){
    assert.throws(()=>restore({...base,check:{...base.check,practice}}))
  }
})
