import test from 'node:test'
import assert from 'node:assert/strict'
import { findLesson, lessons } from '../src/content'
import { assess, decode, initial, localDay, type State } from '../src/learning'
import { markPlan, planKey, validPlan, type Plan } from '../src/planState'
import { completeRecall } from '../src/recallLogic'
import { markSpoken } from '../src/shadowPractice'
import { saveSyntax } from '../src/syntaxLogic'

const day = '2028-02-29'
function session(): Plan {
  return {
    day, focus: 'azure',
    items: [
      {kind: 'drill', id: 'azure-01/lab', reason: 'missed'},
      {kind: 'recall', id: 'azure-01-0', reason: 'due'},
      {kind: 'syntax', id: 'azure-01', reason: 'new'},
      {kind: 'shadow', id: 'azure-01', reason: 'refresh'},
    ],
    marks: {},
  }
}

test('Legacy backups load without creating a plan or retroactively crediting tasks', () => {
  const prior = {...initial(), days: {[day]: 4}, done: {'azure-01/lab': true}}
  const restored = decode(JSON.stringify(prior))
  assert.deepEqual(restored, prior)
  assert.equal(restored.plan, undefined)
  assert.equal(markPlan(restored, 'drill', 'azure-01/lab', true, day), restored)
})

test('Only the requested task on the exact local day can receive a mark', () => {
  const now = new Date(2028, 1, 29, 23, 59, 59)
  const state = {...initial(), plan: session()}
  const nextDay = localDay(new Date(now.getTime() + 1000))
  assert.equal(nextDay, '2028-03-01')
  assert.equal(markPlan(state, 'shadow', 'azure-01', true, nextDay), state)
  assert.equal(markPlan(state, 'syntax', 'azure-02', true, day), state)
  assert.equal(markPlan(state, 'recall', 'azure-01-1', false, day), state)
  assert.equal(markPlan(state, 'drill', 'azure-01/reading', true, day), state)

  const result = markPlan(state, 'shadow', 'azure-01', true, localDay(now))
  assert.deepEqual(result.plan?.marks, {'shadow:azure-01': 'ok'})
  assert.equal(planKey(state.plan.items[2]), 'syntax:azure-01')
  assert.equal(planKey(state.plan.items[3]), 'shadow:azure-01')
})

test('Retries can improve the mark without changing the saved session, days or review schedule', () => {
  const before: State = {
    ...initial(), plan: session(), focus: 'code', days: {[day]: 5},
    reviews: {'azure-01-0': {level: 1, due: 2000}}, missed: {'azure-01/lab': true},
  }
  const snapshot = structuredClone(before)
  const attempt = markPlan(before, 'recall', 'azure-01-0', false, day)
  const pass = markPlan(attempt, 'recall', 'azure-01-0', true, day)
  assert.deepEqual(before, snapshot)
  assert.deepEqual(attempt.plan?.marks, {'recall:azure-01-0': 'practice'})
  assert.deepEqual(pass, {...snapshot, plan: {...session(), marks: {'recall:azure-01-0': 'ok'}}})
  assert.equal(markPlan(attempt, 'recall', 'azure-01-0', false, day), attempt)
  assert.equal(markPlan(pass, 'recall', 'azure-01-0', true, day), pass)
  assert.equal(markPlan(pass, 'recall', 'azure-01-0', false, day), pass)
})

test('Changing focus can preserve earlier work and a partial session survives export and import', () => {
  const plan = session()
  plan.focus = 'alltag'
  plan.items.push(
    {kind: 'drill', id: 'alltag-01/speaking', reason: 'check'},
    {kind: 'drill', id: 'alltag-01/writing', reason: 'continue'},
  )
  const started = markPlan({...initial(), plan}, 'drill', 'azure-01/lab', true, day)
  const state = markPlan(started, 'syntax', 'azure-01', false, day)
  assert.deepEqual(state.plan?.marks, {'drill:azure-01/lab': 'ok', 'syntax:azure-01': 'practice'})
  assert.ok(validPlan(state.plan))
  assert.deepEqual(decode(JSON.stringify(state)), state)
})

test('Each activity credits the matching item once and a revealed card alone earns no credit', () => {
  const now = new Date(2028, 1, 29, 10)
  let state: State = {...initial(), plan: session()}
  state = completeRecall(state, 'azure-01-0', false, now, false)
  assert.deepEqual(state.plan?.marks, {})
  assert.deepEqual(state.days, {})
  state = assess(state, findLesson('azure-01')!, 'lab', false, now)
  state = completeRecall(state, 'azure-01-0', false, now)
  state = saveSyntax(state, 'azure-01', true, now)
  state = markSpoken(state, 'azure-01', 'good', now)
  assert.deepEqual(state.plan?.marks, {
    'drill:azure-01/lab': 'practice', 'recall:azure-01-0': 'practice',
    'syntax:azure-01': 'ok', 'shadow:azure-01': 'ok',
  })
  assert.deepEqual(state.days, {[day]: 4})
})

test('Plans accept one to twelve distinct tasks regardless of current daily goal', () => {
  const items = lessons.slice(0, 13).map(l => ({kind: 'syntax', id: l.id, reason: 'new'}))
  for (const n of [0, 1, 12, 13]) {
    const plan = {...session(), focus: 'mix', items: items.slice(0, n)}
    assert.equal(validPlan(plan), n === 1 || n === 12)
  }
  const plan = session()
  plan.items.push({...plan.items[0], reason: 'new'})
  assert.equal(validPlan(plan), false)
})

test('Malformed backups cannot introduce impossible dates, unavailable tasks or unrelated marks', () => {
  const plan = session()
  const invalid = [
    null, false, [], {}, {...plan, focus: 'unknown'}, {...plan, items: null},
    ...['2027-02-29', '2028-04-31', '2028-13-01', '2028-2-29', day + 'T00:00:00Z', 20280229]
      .map(day => ({...plan, day})),
    ...[null, [], {}, {kind: 'other', id: 'code-01'}, {kind: 'syntax', id: 'missing'},
      {kind: 'shadow', id: 'code-01-0'}, {kind: 'recall', id: 'azure-01-6'},
      {kind: 'recall', id: 'azure-01'}, {kind: 'drill', id: 'alltag-01/lab'},
      {kind: 'drill', id: 'code-01/word'}, {kind: 'drill', id: 'code-01/reading/extra'},
      {kind: 'drill', id: ['code-01/lab']}, {...plan.items[0], reason: 'wrong'}]
      .map(item => ({...plan, items: [item && {reason: 'due', ...item}]})),
    ...[null, [], {'syntax:azure-01': true}, {'shadow:azure-01': 'done'},
      {'drill:azure-01/reading': 'ok'}, {'syntax:azure-02': 'practice'}, {['__proto__']: 'ok'}]
      .map(marks => ({...plan, marks})),
  ]
  for (const bad of invalid) {
    assert.equal(validPlan(bad), false)
    assert.throws(() => decode(JSON.stringify({...initial(), plan: bad})), /Ungültige Sicherung/)
  }
})
