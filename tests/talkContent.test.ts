import test from 'node:test'
import assert from 'node:assert/strict'
import { findTalk, talks } from '../src/content/talks'
import { practiceIndex } from '../src/practiceIndex'

const words=(s:string)=>s.trim().split(/\s+/u).length

test('nine short talks have stable links, three scenarios per track and distinct titles',()=>{
  assert.deepEqual(talks.map(t=>t.id),[
    'platz','tausch','ruhe','lesbar','testen','planung','einfuehrung','alarm','freigabe',
  ])
  assert.deepEqual(talks.map(t=>t.track),[
    'alltag','alltag','alltag','code','code','code','azure','azure','azure',
  ])
  assert.equal(findTalk(),undefined)
  assert.equal(findTalk('unbekannt'),undefined)
  for(const t of talks){
    assert.equal(findTalk(t.id),t)
    assert.ok(t.title.trim()&&t.title.length<=48,t.id)
    assert.ok(t.audience.trim()&&t.situation.trim(),t.id)
    const sameTitle=practiceIndex.filter(item=>item.title===t.title)
    assert.deepEqual(sameTitle.map(item=>item.href),['#vortrag/'+t.id],t.id)
  }
})

test('four prompts and four sentence openings lead to a speech of 235 to 255 words',()=>{
  for(const t of talks){
    assert.equal(t.steps.length,4,t.id)
    assert.equal(t.starters.length,4,t.id)
    assert.equal(new Set(t.steps).size,4,t.id)
    assert.equal(new Set(t.starters).size,4,t.id)
    for(const [i,prompt] of t.steps.entries()){
      assert.match(prompt,/\b(du|dir|dich|dein\p{L}*)\b.*\?$/iu,t.id)
      assert.match(t.starters[i],/\p{L},? …$/u,t.id)
    }
    assert.ok(words(t.model)>=235&&words(t.model)<=255,t.id+' · '+words(t.model))
    assert.doesNotMatch(t.model,/[\d…]/u,t.id)
  }
})

test('all eighteen spoken follow-ups have separate, complete sample answers',()=>{
  const questions=talks.flatMap(t=>t.questions)
  const answers=talks.flatMap(t=>t.answers)
  assert.equal(new Set(questions).size,18)
  assert.equal(new Set(answers).size,18)
  for(const t of talks){
    assert.equal(t.questions.length,2,t.id)
    assert.equal(t.answers.length,2,t.id)
    for(const [i,question] of t.questions.entries()){
      assert.match(question,/^\p{Lu}[\p{L} ,’'-]+\?$/u,t.id)
      assert.doesNotMatch(question,/\p{Lu}{2,}/u,t.id)
      const answer=t.answers[i]
      assert.ok(words(answer)>=20&&words(answer)<=60,t.id)
      assert.match(answer,/\.$/u,t.id)
    }
  }
})
