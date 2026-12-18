import test from 'node:test'
import assert from 'node:assert/strict'
import { findLesson } from '../src/content'
import { dialogs } from '../src/content/dialogs'
import { broadcasts, radioLesson } from '../src/content/radio'
import { articles } from '../src/content/reader'
import { talks } from '../src/content/talks'
import { finishDialog } from '../src/dialogLogic'
import { decode, initial, localDay, type State } from '../src/learning'
import { radioEntry, updateRadio } from '../src/radioPractice'
import { answerReading, resetReading } from '../src/readerLogic'
import { practiceAgain } from '../src/recommendPractice'
import { finishTalk, outline } from '../src/talkPractice'

const now = new Date(2028, 1, 29, 12)
const day = localDay(now)
const [episode] = broadcasts
const [article] = articles
const [talk] = talks
const [dialog] = dialogs

function listen(state: State, score: number, withText: boolean) {
  const {id} = episode
  let s = updateRadio(state, episode, radioEntry(state, id), {type: 'retry'}, now)
  if (withText) s = updateRadio(s, episode, radioEntry(s, id), {type: 'text'}, now)
  episode.questions.forEach(({correct}, question) => {
    const choice = question < score ? correct : (correct + 1) % 3
    s = updateRadio(s, episode, radioEntry(s, id), {type: 'choose', question, choice}, now)
  })
  return updateRadio(s, episode, radioEntry(s, id), {type: 'check'}, now)
}

test('A draft, a hint and an incomplete attempt never become a low score', () => {
  let state = outline(initial(), talk.id, 0, 'Ein eigener Gedanke')
  state = answerReading(state, article, 0, {choice: 0, paragraph: 1}, now)
  state = updateRadio(state, episode, radioEntry(state, episode.id), {type: 'text'}, now)
  state = finishDialog(state, dialog, 0, [{text: 'Guten Tag!', index: 0, confident: false}], now)
  assert.deepEqual(practiceAgain(state), [])
  assert.deepEqual(practiceAgain(initial()), [])
})

test('Every real activity and dialogue role matches its direct link, title and track after restore', () => {
  const all: State = {
    ...initial(),
    reader: Object.fromEntries(articles.map(a => [a.id, {
      readDay: day, best: 0, draft: 'Privater Text', responses: [], pinned: [],
    }])),
    radio: Object.fromEntries(broadcasts.map(b => [b.id, {
      day, best: 0, unaided: 0, notes: 'Privater Text', reply: '', choices: [-1, -1, -1], checked: false, withText: false,
    }])),
    talks: Object.fromEntries(talks.map(t => [t.id, {
      notes: ['Privater Text', '', '', ''], last: {day, question: 0, marks: [false, false, false, false], seconds: 75, reply: 13},
    }])),
    dialogs: Object.fromEntries(dialogs.flatMap(d => [0, 1].map(role => [d.lesson + '/' + role, {day, confident: 0}]))),
  }
  const state = decode(JSON.stringify(all))
  const before = structuredClone(state)
  const list = practiceAgain(state)
  assert.equal(list.length, articles.length + broadcasts.length + talks.length + 2 * dialogs.length)
  const links = new Map(list.map(item => [item.href, item]))
  assert.equal(links.size, list.length)
  for (const [prefix, pool] of [['lesen', articles], ['vortrag', talks]] as const) {
    for (const task of pool) {
      const item = links.get('#' + prefix + '/' + task.id)
      assert.equal(item?.title, task.title)
      assert.equal(item?.track, task.track)
    }
  }
  for (const b of broadcasts) {
    const item = links.get('#radio/' + b.id)
    assert.equal(item?.title, b.title)
    assert.equal(item?.track, radioLesson(b).track)
  }
  for (const d of dialogs) {
    for (const index of [0, 1]) {
      const item = links.get('#dialog/' + d.lesson + (index ? '/b' : '/a'))
      assert.equal(item?.title, d.title)
      assert.equal(item?.track, findLesson(d.lesson)?.track)
      assert.ok(item?.action.includes(d.roles[index]))
    }
  }
  assert.ok(list.every(item => item.score === 0 && item.evidence.includes('0/')))
  assert.ok(!JSON.stringify(list).includes('Privater Text'))
  assert.deepEqual(practiceAgain(state), list)
  assert.deepEqual(state, before)
})

test('Perfect assisted listening still prompts an independent attempt, never inventing an unaided zero', () => {
  let state = listen(initial(), 3, true)
  const [assisted] = practiceAgain(state)
  assert.equal(assisted.href, '#radio/' + episode.id + '/review')
  assert.match(assisted.evidence, /nur mit Transkript.*3\/3/)
  assert.match(assisted.action, /Ohne Transkript/)
  state = listen(state, 1, false)
  const [both] = practiceAgain(state)
  assert.equal(both.score, 1)
  assert.match(both.evidence, /Mit Transkript 3\/3.*ohne 1\/3/)
  state = listen(state, 3, false)
  assert.deepEqual(practiceAgain(state), [])
  assert.deepEqual(practiceAgain(listen(state, 0, true)), [])
  assert.deepEqual(state.days, {[day]: 1})
})

test('An unaided best remains separate from the current transcription flag and an unfinished retry', () => {
  const state = listen(initial(), 2, false)
  const opened = updateRadio(state, episode, radioEntry(state, episode.id), {type: 'text'}, now)
  assert.match(practiceAgain(opened)[0].evidence, /Ohne Transkript.*2\/3/)
  const retry = updateRadio(opened, episode, radioEntry(opened, episode.id), {type: 'retry'}, now)
  assert.equal(practiceAgain(retry)[0].href, '#radio/' + episode.id)
  const guided = updateRadio(retry, episode, radioEntry(retry, episode.id), {type: 'text'}, now)
  assert.match(practiceAgain(guided)[0].action, /laufenden Versuch/)
  assert.equal(practiceAgain(guided)[0].score, 2)
})

test('Reading uses the best combined evidence and answer score, even during a new attempt', () => {
  const read = (s: State, miss: boolean) => article.questions.reduce((state, q, i) =>
    answerReading(state, article, i, {choice: q.correct, paragraph: miss && !i ? (q.paragraph + 1) % 5 : q.paragraph}, now),
    resetReading(s, article.id))
  const state = read(initial(), true)
  const [entry] = practiceAgain(state)
  assert.equal(entry.score, 5)
  assert.equal(entry.total, 6)
  assert.deepEqual(practiceAgain(resetReading(state, article.id)), [entry])
  const improved = read(state, false)
  assert.deepEqual(practiceAgain(improved), [])
  assert.deepEqual(practiceAgain(read(improved, true)), [])
})

test('Each speaking criterion has its own action and success removes only the practised dialogue role', () => {
  const record = (role: 0 | 1, confident: boolean) => [0, 2, 4].map(i => ({index: i + role, text: '', confident}))
  let state = finishDialog(initial(), dialog, 0, record(0, false), now)
  state = finishDialog(state, dialog, 1, record(1, false), now)
  state = finishDialog(state, dialog, 0, record(0, true), now)
  assert.deepEqual(practiceAgain(state).map(i => i.href), ['#dialog/' + dialog.lesson + '/b'])
  const speak = (miss: number) => finishTalk(state, talk.id, {
    marks: [0, 1, 2, 3].map(i => i !== miss), seconds: 110, reply: 30, question: 1,
  }, now)
  for (const [i, concept] of [/gliedern/, /Begründung/, /frei sprechen/, /Rückfrage/].entries()) {
    state = speak(i)
    const entry = practiceAgain(state).find(item => item.kind === 'vortrag')!
    assert.match(entry.action, concept)
    assert.equal(entry.score, 3)
    assert.equal(entry.total, 4)
  }
  state = speak(-1)
  assert.equal(practiceAgain(state).length, 1)
  assert.deepEqual(practiceAgain(finishDialog(state, dialog, 1, record(1, true), now)), [])
})

test('Focus takes precedence, then proportional need and older attempts, without hiding other tracks', () => {
  const reading = articles.find(a => a.track === 'code')!
  const speaking = talks.find(t => t.track === 'azure')!
  const older = '2028-02-20'
  const state: State = {
    ...listen(initial(), 1, false),
    reader: {[reading.id]: {best: 2, readDay: older, draft: '', pinned: [], responses: []}},
    talks: {[speaking.id]: {notes: ['', '', '', ''], last: {day, question: 1, marks: [true, false, false, false], seconds: 100, reply: 10}}},
  }
  const order = (focus: State['focus']) => practiceAgain({...state, focus}).map(item => item.kind)
  assert.deepEqual(order('mix'), ['vortrag', 'lesen', 'radio'])
  assert.deepEqual(order('alltag'), ['radio', 'vortrag', 'lesen'])
  assert.deepEqual(order('code'), ['lesen', 'vortrag', 'radio'])
})
