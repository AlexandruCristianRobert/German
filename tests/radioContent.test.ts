import test from 'node:test'
import assert from 'node:assert/strict'
import { findLesson, trackKeys } from '../src/content'
import { broadcasts, radioById, radioLesson } from '../src/content/radio'
import { radioPrompt, radioWords } from '../src/radioPractice'
import { radioFile, radioIds, radioLessons, relatedRadio, replyLimit } from '../src/radioTypes'

const key=(text:string)=>text.normalize('NFC').trim().toLocaleLowerCase('de').replace(/\s+/gu,' ')

test('nine broadcasts have unique titles, recordings and two-way lesson links',()=>{
  assert.equal(broadcasts.length,9)
  assert.deepEqual(broadcasts.map(b=>b.id),radioIds)
  assert.equal(new Set(broadcasts.map(b=>key(b.title))).size,9)
  assert.equal(new Set(radioIds.map(radioFile)).size,9)
  assert.equal(new Set(Object.values(radioLessons)).size,9)
  assert.equal(radioById('unknown'),undefined)
  assert.equal(relatedRadio('unknown'),undefined)
  for(const track of trackKeys)assert.equal(broadcasts.filter(b=>radioLesson(b).track===track).length,3)
  for(const b of broadcasts){
    assert.match(b.id,/^[a-z]+$/u)
    assert.equal(radioById(b.id),b)
    assert.equal(radioFile(b.id),'radio-'+b.id+'.mp3')
    const lesson=findLesson(radioLessons[b.id])
    assert.ok(lesson,b.id)
    assert.equal(radioLesson(b),lesson)
    assert.equal(relatedRadio(lesson.id),b.id)
    assert.ok(key(b.title)&&b.title.length<=44&&key(b.intro),b.id)
  }
})

test('each script has six distinct speakable turns, with alternating caption labels in the tutor prompt',()=>{
  for(const b of broadcasts){
    assert.equal(b.speakers.length,2)
    assert.notEqual(key(b.speakers[0]),key(b.speakers[1]))
    for(const speaker of b.speakers)assert.ok(key(speaker)&&speaker.length<=38,b.id+' / '+speaker)
    assert.equal(b.turns.length,6)
    assert.equal(new Set(b.turns.map(key)).size,6)
    const count=radioWords(b.turns.join(' '))
    assert.ok(count>=170&&count<=215,b.id+' has '+count+' spoken words')
    const captions=b.turns.map((text,i)=>{
      const label=b.id+' / turn '+(i+1)
      assert.equal(text,text.trim(),label)
      assert.match(text,/\p{L}.*[.?!][“”]?$/u,label)
      assert.doesNotMatch(text,/[\d@:;\r\n()[\]]|\p{Lu}{2,}/u,label)
      return b.speakers[i%2]+' – '+text
    })
    const prompt=radioPrompt(b,'')
    assert.ok(prompt.includes(captions.join('\n\n')),b.id)
    assert.ok(!prompt.includes(b.model),b.id)
  }
})

test('each listening question has three alternatives and its own replayable evidence turn',()=>{
  const prompts=new Set<string>()
  for(const b of broadcasts){
    assert.equal(b.questions.length,3)
    assert.equal(new Set(b.questions.map(q=>q.turn)).size,3,b.id)
    for(const q of b.questions){
      const label=b.id+' / '+q.prompt
      assert.match(q.prompt,/\?$/u,label)
      assert.ok(!prompts.has(key(q.prompt)),label)
      prompts.add(key(q.prompt))
      assert.ok(Number.isInteger(q.turn)&&q.turn>=0&&q.turn<b.turns.length,label)
      assert.ok(b.turns[q.turn].trim()&&b.speakers[q.turn%2],label)
      assert.equal(q.options.length,3)
      const alternatives=q.options.map(text=>key(text).replace(/[.?!]$/u,''))
      assert.ok(alternatives.every(Boolean),label)
      assert.equal(new Set(alternatives).size,3,label)
      assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.options.length,label)
      assert.ok(radioWords(q.why)>=8&&key(q.why)!==key(q.options[q.correct]),label)
    }
  }
  assert.equal(prompts.size,27)
})

test('every track balances the three answer positions across its nine questions',()=>{
  for(const track of trackKeys){
    const questions=broadcasts.filter(b=>radioLesson(b).track===track).flatMap(b=>b.questions)
    const totals=[0,1,2].map(position=>questions.filter(q=>q.correct===position).length)
    assert.deepEqual(totals,[3,3,3],track)
  }
})

test('the German response prompts and examples fit the learner writing exercise',()=>{
  for(const b of broadcasts){
    assert.match(b.task,/auf Deutsch/u,b.id)
    assert.match(b.task,/25 bis 50|fünfundzwanzig bis fünfzig/u,b.id)
    const count=radioWords(b.model)
    assert.ok(count>=28&&count<=45&&b.model.length<=replyLimit,b.id+' model has '+count+' words')
    assert.ok(!b.turns.includes(b.model),b.id)
  }
})
