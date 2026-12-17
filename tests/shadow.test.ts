import {test} from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lessons } from '../src/content'
import { shadow } from '../src/content/shadow'
import { markSpoken, nextTopic, phraseFile, secondsToRepeat, shadowQueue } from '../src/shadowPractice'
import { decode,initial,localDay,offset } from '../src/learning'

test('all lessons have three recordable phrases, an audible focus and a transfer task',()=>{
  assert.deepEqual(Object.keys(shadow).sort(),lessons.map(l=>l.id).sort())
  for(const {id} of lessons){
    const exercise=shadow[id]
    assert.equal(exercise.lines.length,3,id)
    assert.equal(new Set(exercise.lines).size,3,id)
    assert.ok(exercise.tip.trim()&&exercise.transfer.trim()&&exercise.focus.trim())
    assert.ok(exercise.lines.some(line=>line.includes(exercise.focus)),id)
    exercise.lines.forEach((text,i)=>{
      assert.ok(text.trim().split(/\s+/).length>=4,id)
      assert.ok(readFileSync('public/'+phraseFile(id,i)).length>=4000,id)
    })
  }
})

test('shadowing adapts pauses to speech rate and tolerates missing metadata',()=>{
  assert.equal(secondsToRepeat(4.4,1),6)
  assert.equal(secondsToRepeat(4.4,.75),7)
  assert.equal(secondsToRepeat(.4,1),3)
  assert.equal(secondsToRepeat(Infinity,.9),6)
  assert.equal(secondsToRepeat(120,1),20)
})

test('skipping ungraded speaking exercises visits every topic before wrapping',()=>{
  const now=new Date(2026,1,1,12)
  for(const scope of ['alltag','code','azure','mix']){
    const round=shadowQueue(initial(),scope,now)
    let active=round[0]
    for(const topic of round){
      assert.equal(active,topic)
      active=nextTopic(initial(),scope,now,active.id)
    }
    assert.equal(active,round[0])
  }
})

test('speech reviews preserve intervals, daily credits and learning-path selection across backups',()=>{
  const now=new Date(2026,1,1,12)
  const id='code-04'
  const first=markSpoken(initial(),id,'again',now)
  const round=shadowQueue(first,'code',now)
  assert.ok(round.every(x=>x.track==='code'))
  assert.notEqual(round[0].id,id)
  assert.equal(shadowQueue(first,id,now)[0].id,id)
  const due=new Date(now.getTime()+600000)
  assert.equal(shadowQueue(first,'mix',due)[0].id,id)
  const second=markSpoken(first,id,'good',due)
  assert.equal(second.days[localDay(now)],1)
  assert.equal(second.shadow?.[id].level,1)
  const early=markSpoken(second,id,'easy',due)
  assert.deepEqual(early,second)
  const later=markSpoken(early,id,'easy',offset(now,2))
  assert.equal(later.days[localDay(offset(now,2))],1)
  assert.equal(later.shadow?.[id].level,3)
  assert.deepEqual(decode(JSON.stringify(later)),later)
  for(const value of [false,null,{},'2026-02-01',{...later.shadow?.[id],day:'invalid'}]){
    assert.throws(()=>decode(JSON.stringify({...later,shadow:{[id]:value}})))
  }
  assert.throws(()=>decode(JSON.stringify({...later,shadow:{unknown:later.shadow?.[id]}})))
})
