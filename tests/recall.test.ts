import {test} from 'node:test'
import assert from 'node:assert/strict'
import {deck, lessons} from '../src/content'
import {initial,decode,localDay,offset,schedule} from '../src/learning'
import {compare,completeRecall,contexts,question,recallBatch} from '../src/recallLogic'

test('each of the 234 vocabulary cards has a new usable sentence with one or two correctable gaps',()=>{
  assert.deepEqual(Object.keys(contexts).sort(),lessons.map(l=>l.id).sort())
  for(const l of lessons)assert.equal(contexts[l.id].length,l.words.length,l.id)
  const sentences=new Set<string>()
  for(const card of deck){
    const q=question(card)
    assert.ok(q.answers.length===1||q.answers.length===2,card.id)
    assert.ok(q.note.trim().length>20,card.id)
    assert.ok(q.clue.includes('Lücke 1')&&!/[[\]]/.test(q.sentence),card.id)
    assert.notEqual(q.sentence,card.example,card.id)
    assert.ok(!sentences.has(q.sentence),card.id)
    sentences.add(q.sentence)
    for(const answer of q.answers){
      assert.ok(answer.trim()&&answer===answer.trim()&&answer.length<=100,card.id)
      assert.doesNotMatch(answer,/[.!?,:;]+$/,card.id)
      assert.equal(compare(answer.normalize('NFD'),answer),'')
      assert.equal(compare('  '+answer+'  ',answer),'')
      assert.ok(compare('',answer))
    }
  }
})

test('learners receive specific guidance on spelling, punctuation and inflection',()=>{
  assert.match(compare('aushang','Aushang'),/Groß-/)
  assert.match(compare('uebernehmen','übernehmen'),/Umlaute/)
  assert.match(compare('Straßen.','Straßen'),/Satzzeichen/)
  assert.match(compare('Strassen','Straßen'),/ß/)
  assert.match(compare('komm','kommst'),/Endung/)
  assert.match(compare('gekommen','ins Gespräch gekommen'),/3 Wörter/)
  assert.equal(compare('Pull‑Request','Pull-Request'),'')
})

test('mixed sets interleave paths and put due cards first without escaping search filters',()=>{
  const now=new Date(2026,1,1,12)
  const empty=initial()
  const first=recallBatch(deck,empty,now.getTime())
  assert.equal(first.length,6)
  assert.deepEqual(first.map(c=>c.lesson.track),['alltag','code','azure','alltag','code','azure'])
  const second=recallBatch(deck,empty,now.getTime(),first)
  assert.ok(!second.some(c=>first.includes(c)))
  const last=deck.at(-1)!
  const due=schedule(empty,last.id,'again',now.getTime()-600001)
  assert.equal(recallBatch(deck,due,now.getTime())[0],last)
  assert.deepEqual(recallBatch([first[1]],due,now.getTime()),[first[1]])
  assert.deepEqual(recallBatch([],empty,now.getTime()),[])
})

test('a later cloze lapse supersedes an ordinary flashcard success, and a reveal earns no credit',()=>{
  const at=new Date(2026,1,1,12)
  const id=deck[0].id
  const reveal=completeRecall(initial(),id,false,at,false)
  assert.deepEqual(reveal.days,{})
  assert.equal(reveal.reviews[id].level,0)
  const failed=completeRecall(initial(),id,false,at)
  const recovered=schedule(failed,id,'good',at.getTime()+600000)
  assert.equal(recovered.reviews[id].level,1)
  const newTime=at.getTime()+660000
  const missed=completeRecall(recovered,id,false,new Date(newTime))
  assert.equal(missed.reviews[id].due,newTime+600000)
  assert.equal(missed.days[localDay(at)],1)
})

test('a correction adds one review and daily credit, early retries never postpone it',()=>{
  const now=new Date(2026,1,1,12)
  const id=deck[0].id
  const helped=completeRecall(initial(),id,false,now)
  assert.equal(helped.days[localDay(now)],1)
  assert.equal(helped.reviews[id].due,now.getTime()+600000)
  const early=new Date(now.getTime()+90000)
  assert.deepEqual(completeRecall(helped,id,true,early),helped)
  assert.deepEqual(completeRecall(helped,id,false,early),helped)
  const later=completeRecall(helped,id,true,new Date(helped.reviews[id].due))
  assert.equal(later.reviews[id].level,1)
  assert.equal(later.days[localDay(now)],1)
  const tomorrow=offset(now,1)
  const again=completeRecall(later,id,true,tomorrow)
  assert.equal(again.days[localDay(tomorrow)],1)
  assert.equal(again.reviews[id].due,later.reviews[id].due)
  assert.deepEqual(decode(JSON.stringify(again)),again)
  for(const recall of [null,[],{unknown:helped.recall?.[id]},{[id]:{day:'q',independent:true}},{[id]:{day:localDay(now),independent:[]}}])
    assert.throws(()=>decode(JSON.stringify({...again,recall})))
})
