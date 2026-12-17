import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../src/content'
import { guidance } from '../src/content/writing'
import { decode,initial } from '../src/learning'
import { prompt } from '../local/tutor'

test('every writing task has a reader, register, tailored focus and three usable starters',()=>{
  assert.deepEqual(Object.keys(guidance).sort(),lessons.map(l=>l.id).sort())
  for(const {id} of lessons){
    const {format,audience,start,focus}=guidance[id]
    assert.ok(format.trim()&&audience.trim()&&focus.trim(),id)
    assert.equal(start.length,3,id)
    assert.equal(new Set(start).size,3,id)
    for(const sentence of start)assert.ok(sentence.trim()&&!/[\s.…]$/.test(sentence),id)
  }
})

test('old backups remain valid, versioned texts survive import, malformed originals fail',()=>{
  assert.deepEqual(decode(JSON.stringify(initial())),initial())
  const id=lessons[0].id
  const backup={...initial(),drafts:{[id]:'Revision'},writingOriginals:{[id]:'Erste Fassung'}}
  assert.deepEqual(decode(JSON.stringify(backup)),backup)
  for(const value of [null,false,[],{unknown:'abc'},{[id]:5},{[id]:'x'.repeat(8001)}])
    assert.throws(()=>decode(JSON.stringify({...backup,writingOriginals:value})))
})

test('AI feedback uses the curriculum rubric without transmitting unsent versions or solutions',()=>{
  for(const lesson of lessons){
    const input=prompt({mode:'writing',lesson:lesson.id,messages:[{role:'user',text:'Guten Abend!'}],
      writingOriginals:{[lesson.id]:'privat: erster Entwurf'}})
    const result=JSON.parse(input.slice(input.lastIndexOf('\n')+1))
    assert.deepEqual(result.lesson.criteria.check,lesson.writing.check)
    assert.equal(result.lesson.criteria.audience,guidance[lesson.id].audience)
    assert.ok(!input.includes('privat: erster Entwurf')&&!input.includes(JSON.stringify(lesson.writing.model)))
  }
})
