import assert from 'node:assert/strict'
import test from 'node:test'
import { checkItems, results } from '../src/check'
import { findLesson, steps, trackKeys } from '../src/content'
import { transferItems } from '../src/content/checkPractice'
import { suggest } from '../src/dailyPlan'
import { accepted, decode, initial, normalize } from '../src/learning'

// Keep these independent of checkItems. A v1 file carries answer positions,
// not the question text or its old answer key.
const answers = [0, 1, 2, 1, 0, 2, 1, 2, 0]
const targets = [
  'alltag-01/grammar', 'code-05/speaking', 'alltag-01/listening',
  'code-06/grammar', 'azure-15/writing', 'code-01/listening',
  'azure-14/grammar', 'alltag-02/writing', 'azure-01/listening',
]
const areas = ['Grammatik', 'Ausdruck', 'Hörverstehen']

test('existing Kurzcheck scores keep their item, area and answer positions', () => {
  assert.deepEqual(checkItems.map(q => q.answer), answers)
  assert.equal(results(answers).score, 9)
  const expected = [0, 1, 2, 0, 1, 2, 0, 1, 2]
  for (const [i, key] of answers.entries()) {
    const saved = [...answers]
    saved[i] = (key + 1) % 3
    const state = decode(JSON.stringify({...initial(), check: {answers: saved, day: '2026-03-10'}}))
    const outcome = results(state.check!.answers)
    assert.equal(outcome.score, 8)
    assert.equal(outcome.areas[0].area, areas[expected[i]])
    assert.deepEqual(outcome.mistakes.map(q => q.target.join('/')), [targets[i]])
  }
})

test('each focused daily plan can offer one real diagnostic follow-up in every area', () => {
  assert.deepEqual(checkItems.map(q => q.target.join('/')), targets)
  assert.equal(new Set(checkItems.map(q => q.title)).size, checkItems.length)
  for (const {title, cue, target: [id, skill]} of checkItems) {
    const lesson = findLesson(id)
    assert.ok(lesson && steps(lesson).includes(skill), id)
    assert.ok(title.trim() && title.length <= 45)
    assert.ok(cue.trim() && cue.length <= 160)
  }
  const check = {answers: answers.map(n => (n + 1) % 3), day: '2026-03-10'}
  for (const focus of trackKeys) {
    const items = checkItems.filter(q => findLesson(q.target[0])?.track === focus)
    assert.deepEqual(items.map(q => q.area).sort(), [...areas].sort())
    const plan = suggest({...initial(), focus, check}, new Date(2026, 2, 11, 12), 12)
    const fromCheck = plan.filter(p => p.reason === 'check')
    assert.deepEqual(fromCheck.map(p => p.id).sort(), items.map(q => q.target.join('/')).sort())
  }
})

test('each transfer calls for a short typed answer in a new sentence', () => {
  assert.equal(transferItems.length, checkItems.length)
  assert.equal(new Set(transferItems.map(t => t.prompt)).size, transferItems.length)
  const samples = [
    'dem', 'hieltest', 'Familienbildern', 'wären', 'auf den Grund',
    'Nummern', 'Trotzdem dauert', 'bis wann', 'morgen früh',
  ]
  for (const [i, item] of transferItems.entries()) {
    for (const part of [item.before, item.after, item.prompt, item.hint, item.why]) {
      assert.ok(part.trim() && part === part.trim() && !part.includes('___'))
    }
    assert.notEqual(item.prompt, checkItems[i].question)
    assert.equal(!!item.audio, checkItems[i].area === 'Hörverstehen')
    assert.ok(accepted(samples[i], item.answers), checkItems[i].title)
    assert.equal(new Set(item.answers.map(normalize)).size, item.answers.length)
    for (const answer of item.answers) {
      assert.match(answer, /^\p{L}+(?: \p{L}+){0,2}$/u)
      assert.ok(accepted('  ' + answer.toUpperCase() + '  ', item.answers))
    }
  }
})

test('listening transfers use three fresh clips with both the answer and contrasting evidence', () => {
  const clips = transferItems.filter(t => t.audio)
  assert.equal(clips.length, 3)
  assert.equal(new Set(clips.map(t => t.audio)).size, 3)
  const contrasts = ['mit den Freunden', 'die genauen Beschreibungen', 'heute Nachmittag']
  for (const [i, item] of clips.entries()) {
    const lesson = findLesson(item.audio!)
    assert.ok(lesson && !checkItems.some(q => q.audio === lesson.id))
    assert.ok(lesson.listening.includes(contrasts[i]), lesson.id)
    assert.ok(item.answers.some(a => lesson.listening.includes(a)), lesson.id)
    assert.ok(!accepted(contrasts[i], item.answers))
  }
})
