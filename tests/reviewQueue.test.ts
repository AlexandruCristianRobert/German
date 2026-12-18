import test from 'node:test'
import assert from 'node:assert/strict'
import {deck} from '../src/content'
import {decode, initial, localDay, offset, schedule, type State} from '../src/learning'
import {completeRecall} from '../src/recallLogic'
import {rateFlashcard} from '../src/flashcards'
import {overview,batch,scheduled} from '../src/reviewQueue'
import type {OwnCard} from '../src/ownTypes'

const now=new Date(2028,1,29,12,30,0)
const time=now.getTime()
const day=localDay(now)
const [a,b,c]=deck
const own=(i:number,due:number):OwnCard=>({
  id:i.toString(16).padStart(24,'0'),term:'Beispiel '+i,meaning:'example',track:'azure',gap:'',example:'',
  day:'2028-02-27',review:{level:1,due},
})

test('seven local dates include late items today and distinguish the exact deadline from later today',()=>{
  const tomorrow=new Date(2028,2,1).getTime()
  const s:State={...initial(),own:[own(1,time-20),own(2,tomorrow),own(3,+offset(now,7))],reviews:{
    [a.id]:{level:0,due:time},[b.id]:{level:1,due:tomorrow-1},[c.id]:{level:1,due:+offset(now,6)},
  }}
  const report=overview(s,now,'mix')
  assert.deepEqual(report.days.map(d=>d.items.length),[3,1,0,0,0,0,1])
  assert.deepEqual(report.due.map(e=>e.due),[time-20,time])
  assert.equal(report.days[1].date.getDate(),1)
  assert.equal(report.next.due,tomorrow-1)
  assert.equal(report.list.length,6)
  assert.deepEqual(report.weak.map(e=>e.card.id),[a.id])
  assert.equal(scheduled(s,'azure').length,3)
  assert.equal(scheduled(s,'alltag').length,3)
  assert.deepEqual(scheduled(s,'code'),[])
})

test('calendar bins preserve local midnight through both clock changes',()=>{
  for(const date of [new Date(2026,2,28,18),new Date(2026,9,24,18)]){
    const due=new Date(date.getFullYear(),date.getMonth(),date.getDate()+2).getTime()
    const result=overview({...initial(),own:[own(1,due-1),own(2,due)]},date,'mix')
    assert.deepEqual(result.days.map(d=>d.items.length),[0,1,1,0,0,0,0])
  }
})

test('practice batches interleave sources by deadline, retaining the rest and leaving inputs untouched',()=>{
  const s:State={...initial(),own:Array.from({length:12},(_,i)=>own(i+1,time-20-i)),reviews:{
    [a.id]:{level:1,due:time},[b.id]:{level:1,due:time-2},
  }}
  const pending=scheduled(s,'mix')
  const ids=pending.map(e=>e.card.id)
  assert.deepEqual(batch(pending).map(e=>e.card.id),[ids[0],b.id,ids[1],a.id,ids[2],ids[3]])
  assert.deepEqual(pending.map(e=>e.card.id),ids)
  assert.equal(batch(pending.slice(1,2)).length,1)
  assert.deepEqual(batch([]),[])
})

test('one self-assessment point per card each local day, independent of sentence attempts',()=>{
  const first=rateFlashcard(initial(),a.id,'good',now)
  const repeated=rateFlashcard(first,a.id,'easy',now)
  assert.equal(repeated,first)
  const missed=rateFlashcard(repeated,a.id,'again',now)
  assert.equal(missed.days[day],1)
  assert.equal(missed.reviews[a.id].due,time+600000)
  const later=rateFlashcard(missed,a.id,'good',new Date(time+600000))
  assert.equal(later.days[day],1)
  assert.equal(later.reviews[a.id].level,1)
  const typed=completeRecall(later,a.id,true,new Date(time+620000))
  assert.equal(typed.days[day],2)
  const tomorrow=offset(now,1)
  const after=rateFlashcard(typed,a.id,'good',tomorrow)
  assert.equal(after.days[localDay(tomorrow)],1)
  assert.deepEqual(decode(JSON.stringify(after)),after)
})

test('a passive rating cannot remove an assisted sentence from the targeted queue',()=>{
  const helped=completeRecall(initial(),a.id,false,now)
  const passive=rateFlashcard(helped,a.id,'good',new Date(time+600000))
  assert.equal(overview(passive,now,'mix').weak.length,1)
  const independent=completeRecall(passive,a.id,true,new Date(time+600001))
  assert.equal(overview(independent,now,'mix').weak.length,0)
})

test('an immediate copied answer cannot promote the daily mark, but a due attempt can',()=>{
  for(const attempted of [true,false]){
    const s:State={...initial(),plan:{day,focus:'mix',items:[{kind:'recall',id:a.id,reason:'due'}],marks:{}}}
    const failed=completeRecall(s,a.id,false,now,attempted)
    const retry=completeRecall(failed,a.id,true,new Date(time+599999))
    assert.equal(retry.recall?.[a.id].independent,false)
    assert.equal(retry.plan?.marks['recall:'+a.id],'practice')
    assert.equal(retry.reviews[a.id].due,time+600000)
    assert.equal(retry.days[day],1)
    const solved=completeRecall(retry,a.id,true,new Date(time+600000))
    assert.equal(solved.plan?.marks['recall:'+a.id],'ok')
    assert.equal(solved.recall?.[a.id].independent,true)
    assert.equal(solved.days[day],1)
  }
  assert.equal(schedule(initial(),a.id,'again',time).flashDays,undefined)
})
