import test from 'node:test'
import assert from 'node:assert/strict'
import { checkItems } from '../src/check'
import { byTrack, deck, findLesson, lessons, steps, trackKeys } from '../src/content'
import { suggest, type PlanItem } from '../src/dailyPlan'
import { assess, finished, initial, localDay, schedule, type State } from '../src/learning'
import { completeRecall } from '../src/recallLogic'

const now = new Date(2026, 11, 31, 23, 55)
const time = now.getTime()
const today = localDay(now)
const earlier = localDay(new Date(2026, 11, 30))
const [everyday, second, third] = byTrack('alltag')
const [technical, other] = byTrack('code')
const [azure] = byTrack('azure')
const key = (item: PlanItem) => item.kind + ':' + item.id
const activity = (item: PlanItem) => item.kind === 'drill' ? item.id.split('/')[1] : item.kind
const productive = (item: PlanItem) => ['speaking', 'writing'].includes(activity(item))
function topic(item: PlanItem) {
  const lesson = item.kind === 'recall'
    ? deck.find(c => item.id === c.id)?.lesson : findLesson(item.id.split('/')[0])
  assert.ok(lesson)
  if (item.kind === 'drill') assert.ok(steps(lesson).some(s => item.id === lesson.id + '/' + s))
  return lesson
}

function backlog(): State {
  return {
    ...initial(),
    reviews: Object.fromEntries(deck.slice(0, 60).map((c, i) => [c.id, { due: time - 1000 + i, level: 2 }])),
  }
}

function mastered(): State {
  const done = Object.fromEntries(lessons.flatMap(l => steps(l).map(skill => [l.id + '/' + skill, true])))
  return { ...initial(), done }
}

test('mixed plans cover every path, practice real technical material and include output even for short sessions', () => {
  for (let count = 1; count <= 12; count++) {
    const plan = suggest(initial(), now, count)
    assert.equal(plan.length, count)
    assert.ok(plan.every(p => p.reason === 'new'))
    assert.ok(plan.some(p => activity(p) === 'lab' && topic(p).lab))
    if (count >= 2) assert.ok(plan.some(productive))
    const tracks = plan.map(p => topic(p).track)
    if (count >= 3) assert.equal(new Set(tracks.slice(0, 3)).size, trackKeys.length)
    assert.ok(tracks.every((track, i) => !i || track !== tracks[i - 1]))
  }
  assert.deepEqual(new Set(suggest(initial(), now, 6).map(activity)),
    new Set(['reading', 'listening', 'grammar', 'lab', 'speaking', 'writing']))
})

test('specific focus filters all tasks, including earlier activity, due reviews, missed questions and check targets', () => {
  for (const focus of trackKeys) {
    const out = lessons.find(l => l.track !== focus)!
    const state: State = {
      ...backlog(), focus, last: out.id, drafts: { [out.id]: 'Mein Entwurf' },
      missed: { [out.id + '/grammar']: true },
      check: { day: earlier, answers: checkItems.map(q => (q.answer + 1) % 3) },
      shadow: { [out.id]: { level: 0, day: earlier, due: time } },
    }
    const plan = suggest(state, now, 12)
    assert.equal(plan.length, 12)
    assert.ok(plan.every(item => topic(item).track === focus))
    assert.ok(plan.some(productive))
    assert.ok(plan.some(p => p.reason === 'new'))
    assert.equal(new Set(plan.map(key)).size, 12)
  }
})

test('due reviews prioritize the earliest deadline and cover each mode without flooding the plan', () => {
  const state = backlog()
  state.syntax = { [technical.id]: { level: 2, day: earlier, due: time - 3000 } }
  state.shadow = { [azure.id]: { level: 1, day: earlier, due: time - 500 } }
  const plan = suggest(state, now, 5)
  assert.deepEqual(plan[0], { kind: 'syntax', id: technical.id, reason: 'due' })
  assert.deepEqual(new Set(plan.filter(p => p.reason === 'due').map(p => p.kind)), new Set(['syntax', 'recall', 'shadow']))
  assert.ok(plan.some(p => p.kind === 'recall' && p.id === deck[0].id))
  assert.ok(plan.some(p => p.reason === 'new'))
  assert.ok(plan.some(productive))
})

test('a large backlog in one mode leaves space for new topics, other tracks and productive drills', () => {
  for (let count = 3; count <= 12; count++) {
    const plan = suggest(backlog(), now, count)
    assert.equal(plan[0].kind, 'recall')
    assert.ok(plan.filter(p => p.kind === 'recall').length <= Math.ceil(count / 3))
    assert.ok(plan.some(p => p.reason === 'new'))
    assert.ok(plan.some(productive))
    assert.equal(new Set(plan.map(item => topic(item).track)).size, trackKeys.length)
  }
})

test('completed skills can still fill missing technical or productive practice alongside an unfinished course', () => {
  for (const finished of [/^(code|azure)-/, /\/(speaking|writing)$/, /^(code|azure)-|\/(speaking|writing)$/]) {
    const done = Object.fromEntries(Object.entries(mastered().done).filter(([id]) => finished.test(id)))
    const state = { ...backlog(), done, syntax: { [second.id]: { level: 1, day: earlier, due: time } } }
    for (const size of [3, 5, 8, 12]) {
      const plan = suggest(state, now, size)
      assert.ok(plan.some(p => topic(p).lab))
      assert.ok(plan.some(productive))
      assert.ok(plan.some(p => p.reason === 'new' || p.reason === 'continue'))
    }
  }
})

test('a due instant is inclusive, but future or already credited cards and sentences stay out until eligible', () => {
  const late = { day: earlier, level: 1, due: time + 1 }
  const credited = { day: today, level: 0, due: time - 1 }
  const state: State = {
    ...initial(),
    reviews: { [deck[0].id]: { level: 1, due: time }, [deck[1].id]: late, [deck[2].id]: credited },
    recall: { [deck[2].id]: { day: today, independent: false } },
    syntax: { [everyday.id]: late, [second.id]: credited },
    shadow: { [technical.id]: late, [azure.id]: credited },
  }
  const due = (date: Date) => suggest(state, date, 12).filter(p => p.reason === 'due').map(key)
  assert.deepEqual(due(now), ['recall:' + deck[0].id])
  assert.deepEqual(new Set(due(new Date(time + 1))), new Set([
    'recall:' + deck[0].id, 'recall:' + deck[1].id, 'syntax:' + everyday.id, 'shadow:' + technical.id,
  ]))
  assert.equal(due(new Date(2027, 0, 1, 0, 0)).length, 7)
})

test('lesson mistakes and failed check targets are each addressed, without duplicating already corrected work', () => {
  const [first, secondCheck, thirdCheck] = checkItems
  const state: State = {
    ...backlog(),
    check: { day: earlier, answers: checkItems.map((q, i) => i < 3 ? (q.answer + 1) % 3 : q.answer) },
    missed: { [first.target.join('/')]: true, [everyday.id + '/words']: true },
    done: { [first.target.join('/')]: true, [thirdCheck.target.join('/')]: true },
  }
  const plan = suggest(state, now, 5)
  assert.equal(plan.filter(item => item.reason === 'missed').length, 1)
  assert.ok(plan.some(p => p.reason === 'missed' && p.id === first.target.join('/')))
  assert.ok(plan.some(p => p.reason === 'check' && p.id === secondCheck.target.join('/')))
  assert.ok(!plan.some(p => p.id === thirdCheck.target.join('/')))
  assert.ok(plan.some(p => p.reason === 'new'))
  assert.equal(new Set(plan.map(key)).size, 5)
})

test('resume the actual unfinished lesson or saved writing, then balance paths in a mix', () => {
  const state: State = {
    ...initial(), last: other.id,
    done: { [other.id + '/reading']: true, [third.id + '/grammar']: true },
  }
  const plan = suggest(state, now, 5)
  assert.deepEqual(plan[0], { kind: 'drill', id: other.id + '/listening', reason: 'continue' })
  assert.equal(new Set(plan.slice(0, 3).map(p => topic(p).track)).size, trackKeys.length)
  state.drafts[other.id] = 'Ich schlage vor, dass …'
  assert.deepEqual(suggest(state, now, 1), [{ kind: 'drill', id: other.id + '/writing', reason: 'continue' }])
})

test('a closing vocabulary round requires the other steps, respects focus and replaces its own recall cards', () => {
  const state = backlog()
  const id = everyday.id + '/words'
  const round = { kind: 'drill', id, reason: 'continue' }
  for (const skill of steps(everyday)) {
    if (skill === 'words') continue
    assert.ok(!suggest(state, now, 12).some(p => p.id === id))
    state.done[everyday.id + '/' + skill] = true
  }
  for (const count of [1, 3, 5, 8, 12]) {
    const plan = suggest(state, now, count)
    assert.deepEqual(plan[0], round)
    assert.equal(plan.length, count)
    assert.ok(!plan.some(p => p.kind === 'recall' && topic(p) === everyday))
    if (count >= 3) assert.ok(plan.some(p => p.kind === 'recall') && plan.some(productive))
  }
  assert.ok(!suggest({ ...state, focus: 'code' }, now, 12).some(p => p.id === id))
  assert.ok(!suggest(state, now, 12, ['drill:' + id]).some(p => p.id === id))
  state.done[id] = true
  assert.ok(!suggest(state, now, 12).some(p => p.id === id))
})

test('when only vocabulary remains, the latest lesson closes first and others follow', () => {
  const state = mastered()
  for (const l of lessons) delete state.done[l.id + '/words']
  state.last = azure.id
  assert.equal(suggest(state, now, 3)[0].id, azure.id + '/words')
  for (let i = 0; i < lessons.length; i++) {
    const plan = suggest(state, now, 5)
    const closing = plan.filter(p => activity(p) === 'words')
    assert.equal(closing.length, 1)
    assert.equal(closing[0].reason, 'continue')
    state.done[closing[0].id] = true
    assert.ok(finished(state, topic(closing[0])))
  }
  assert.ok(lessons.every(l => finished(state, l)))
})

test('daily mixed study at every goal completes the course and turns vocabulary rounds into spaced recall', () => {
  for (const goal of [3, 5, 8, 12]) {
    let state: State = { ...initial(), goal }
    let recalls = 0
    // At least one new step per session is enough to finish in this bound.
    const maxDays = lessons.reduce((n, l) => n + steps(l).length, 0)
    for (let i = 0; i < maxDays && !lessons.every(l => finished(state, l)); i++) {
      const date = new Date(time + 86_400_000 * i)
      const items = suggest(state, date, goal)
      const day = localDay(date)
      state = { ...state, plan: { day, focus: state.focus, items, marks: {} } }
      assert.equal(items.length, goal)
      for (const item of items) {
        const lesson = topic(item)
        if (item.kind === 'recall') {
          assert.ok(state.reviews[item.id].due <= date.getTime())
          state = completeRecall(state, item.id, true, date)
          recalls++
        } else {
          assert.equal(item.kind, 'drill')
          const skill = steps(lesson).find(s => s === activity(item))!
          if (skill === 'words') {
            assert.ok(!state.done[item.id])
            // Mirror the six ratings in WordRound and its onFinish callback.
            for (const card of deck.filter(c => c.lesson === lesson)) {
              state = schedule(state, card.id, 'good', date.getTime())
            }
          }
          state = assess(state, lesson, skill, true, date)
          if (skill === 'words') assert.ok(finished(state, lesson))
        }
        assert.equal(state.plan?.marks[key(item)], 'ok')
      }
      assert.equal(state.days[day], goal)
    }
    assert.ok(lessons.every(l => finished(state, l)), 'Unfinished lessons at goal ' + goal)
    assert.equal(Object.keys(state.reviews).length, deck.length)
    assert.ok(recalls > 0)
  }
})

test('fully completed material rotates by local date and still favors outstanding mistakes', () => {
  const state = mastered()
  const plan = suggest(state, now, 12)
  assert.equal(plan.length, 12)
  assert.ok(plan.every(item => item.kind === 'drill' && item.reason === 'refresh'))
  assert.ok(plan.some(productive))
  assert.notDeepEqual(suggest(state, new Date(2027, 0, 1), 12), plan)
  state.missed[technical.id + '/lab'] = true
  assert.deepEqual(suggest(state, now, 1), [{ kind: 'drill', id: technical.id + '/lab', reason: 'missed' }])
})

test('kind-specific exclusions, replacement batches and deterministic output never mutate input', () => {
  const data = { day: earlier, level: 2, due: time }
  const state: State = { ...backlog(), shadow: { [technical.id]: data }, syntax: { [technical.id]: data } }
  const original = structuredClone(state)
  const skip = ['shadow:' + technical.id, 'recall:' + deck[0].id]
  const before = [...skip]
  const first = suggest(state, now, 12, skip)
  assert.deepEqual(suggest(state, now, 12, skip), first)
  assert.ok(first.some(p => key(p) === 'syntax:' + technical.id))
  assert.ok(!first.some(p => skip.includes(key(p))))
  const second = suggest(state, now, 12, [...skip, ...first.map(key)])
  assert.equal(second.length, 12)
  assert.equal(new Set([...first, ...second].map(key)).size, 24)
  assert.deepEqual(state, original)
  assert.deepEqual(skip, before)
  assert.equal(now.getTime(), time)
  assert.deepEqual(suggest(state, now, 0), [])
  assert.equal(suggest(state, now, 30).length, 12)
})
