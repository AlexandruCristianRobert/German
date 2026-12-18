import test from 'node:test'
import assert from 'node:assert/strict'
import { ownSentences, ownWords, ownRange, withExample, withGap } from '../src/ownSelection'
import { blankDraft, ownLimits } from '../src/ownTypes'

test('a learner can isolate the last sentence of a long passage and restore the context',()=>{
  const lines=[
    'Unser Nachtbus hält nur auf Wunsch am Markt.', 'Soll das so bleiben?',
    'Die Stadt will die Fahrzeit um einige Minuten verkürzen.', 'Das hat einen Haken.',
    'Wer hier umsteigt, muss die Haltestelle schon beim Einstieg nennen.',
    'Daran denkt kaum jemand.', 'Eine Durchsage wäre sinnvoll.',
    'Die Fahrerin hat eine andere Idee.', 'Am besten hören wir selbst, was sie vorschlägt.',
    'Ich würde den Markt als festen Halt in den Fahrplan aufnehmen.'
  ]
  const example=lines.join('  ')
  const parts=ownSentences(example)
  assert.deepEqual(parts,lines)
  const draft={...blankDraft(),example,origin:'radio/nachtbus',gap:'festen Halt'}
  const shortened=withExample(draft,parts[9])
  assert.equal(ownRange(shortened.example,5,6),'festen Halt')
  assert.equal(shortened.gap,draft.gap)
  assert.deepEqual(withExample(shortened,example),draft)
  assert.deepEqual(ownSentences(' \r\n '),[])
})

test('word chips retain German spelling, combining marks, apostrophes and technical terms',()=>{
  const sentence='„E-Mail, Straßenbahn, geht’s, Bu\u0308ro, AZ-400, .NET, C#, C++, CI/CD und Node.js!“'
  const words=ownWords(sentence)
  assert.deepEqual(words.map(w=>w.text),[
    'E-Mail','Straßenbahn','geht’s','Bu\u0308ro','AZ-400','.NET','C#','C++','CI/CD','und','Node.js'
  ])
  for(const [i,w] of words.entries()){
    assert.equal(sentence.slice(w.start,w.end),w.text)
    assert.equal(ownRange(sentence,i,i),w.text)
  }
})

test('selecting either endpoint first retains intervening punctuation and spacing exactly',()=>{
  const sentence='Sie hofft,  dass er\u00a0kommt.'
  const phrase='hofft,  dass er\u00a0kommt'
  assert.equal(ownRange(sentence,1,4),phrase)
  assert.equal(ownRange(sentence,4,1),phrase)
  assert.equal(ownRange('Der Markt und der Markt',3,4),'der Markt')
  assert.equal(ownRange('?!',0,0),undefined)
  assert.equal(ownRange(sentence,-1,0),undefined)
  assert.equal(ownRange(sentence,0,5),undefined)
  const limit='a'.repeat(ownLimits.gap)
  assert.equal(ownRange(limit,0,0),limit)
  assert.equal(ownRange(limit+'b',0,0),undefined)
  assert.equal(ownRange(limit+' b',0,1),undefined)
})

test('choosing a range supplies a term for a fresh card and protects independently entered forms',()=>{
  const initial={...blankDraft('code'),origin:'lesson/code-01',example:'Sie erkundigt sich nach dem Stand.'}
  const first=withGap(initial,'erkundigt',false)
  const final=withGap(first,'erkundigt sich',false)
  assert.equal(first.term,first.gap)
  assert.deepEqual(final,{...initial,term:'erkundigt sich',gap:'erkundigt sich'})
  const edited={...initial,term:'sich erkundigen',meaning:'nachfragen'}
  assert.deepEqual(withGap(edited,'erkundigt sich',true),{...edited,gap:'erkundigt sich'})
  assert.equal(withGap(initial,'Stand',true).term,'Stand')
  assert.equal(withGap(final,'',false).term,final.term)
  assert.equal(withGap(final,'nicht enthalten',false).term,final.term)
})

test('editing the example retains repeated matches until the last exact occurrence disappears',()=>{
  const draft={...blankDraft(),term:'der Bus',example:'Ein Bus ist da. Ein Bus fehlt.',gap:'Bus'}
  assert.equal(withExample(draft,draft.example).gap,'Bus')
  assert.equal(withExample(draft,'Der Bus kommt.').gap,'Bus')
  assert.deepEqual(withExample(draft,'Es kommt niemand.'),{...draft,example:'Es kommt niemand.',gap:''})
  assert.equal(withExample(draft,'').gap,'')
  assert.equal(withExample(draft,'bus').gap,'')
})
