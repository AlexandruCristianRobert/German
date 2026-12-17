import test from 'node:test'
import assert from 'node:assert/strict'
import { byTrack, deck, steps } from '../src/content'
import {
  accepted, assess, complete, dayCard, decode, dueCards, finished, initial, keyFor,
  localDay, nextStep, normalize, offset, recommended, record, schedule, streak, type State,
} from '../src/learning'
import type { Lesson } from '../src/types'

const [everyday, second] = byTrack('alltag')
const [programming] = byTrack('code')
const [devops] = byTrack('azure')
const [a, b, c] = deck
const start = new Date(2026, 11, 31, 23, 59, 59)
const now = start.getTime()
const day = 86_400_000

test('Practicing early cannot artificially increase the interval but can flag a lapse', () => {
  const saved = schedule(initial(),a.id,'good',now)
  for (const rating of ['good','easy'] as const) {
    assert.deepEqual(schedule(saved,a.id,rating,now+1000),saved)
  }
  assert.equal(schedule(saved,a.id,'again',now+1000).reviews[a.id].due,now+601000)
})

function finish(state: State, lesson: Lesson) {
  return steps(lesson).reduce((s, skill) => assess(s, lesson, skill, true, start), state)
}

test('German answers ignore case, whitespace and Unicode composition, preserving different letters', () => {
  assert.equal(normalize('  WA\u0308RE\t GEWESEN '), 'wäre gewesen')
  assert.ok(accepted('  UMso ', ['desto', 'umso']))
  assert.ok(!accepted('wurde', ['würde']))
  assert.ok(!accepted('Strasse', ['Straße']))
  assert.ok(!accepted('', ['dem']))
})

test('Assessments count attempts once each, keep one completion per skill and clear only the corrected error', () => {
  const empty = initial()
  const wrong = assess(assess(empty, everyday, 'reading', false, start), everyday, 'grammar', false, start)
  const corrected = assess(wrong, everyday, 'reading', true, start)
  assert.deepEqual(empty, initial())
  assert.equal(wrong.missed[keyFor(everyday, 'reading')], true)
  assert.ok(!corrected.missed[keyFor(everyday, 'reading')])
  assert.ok(corrected.missed[keyFor(everyday, 'grammar')])
  assert.equal(corrected.days['2026-12-31'], 3)
  assert.equal(complete(corrected, everyday), 2)
  assert.equal(complete(corrected, programming), 0)
  assert.equal(nextStep(corrected, everyday), 'listening')
  assert.ok(!finished(corrected, everyday))
})

test('Next step skips completed tasks and includes the lab only for technical lessons', () => {
  for (const lesson of [everyday, programming, devops]) {
    const s = steps(lesson).filter(k => k !== 'lab')
      .reduce((state, k) => assess(state, lesson, k, true, start), initial())
    assert.equal(finished(s, lesson), lesson === everyday)
    if (lesson !== everyday) assert.equal(nextStep(s, lesson), 'lab')
    assert.ok(finished(finish(s, lesson), lesson))
  }
})

test('Recommendations rotate through tracks, resume unfinished lessons and respect focus changes', () => {
  let s = initial()
  for (const lesson of [everyday, programming, devops, second]) {
    assert.equal(recommended(s), lesson)
    s = finish({ ...s, last: lesson.id }, lesson)
  }
  assert.equal(recommended({ ...initial(), last: second.id }), second)
  assert.equal(recommended({ ...initial(), last: second.id, focus: 'azure' }), devops)
  assert.equal(recommended({ ...initial(), last: devops.id, focus: 'code' }), programming)
  const done = byTrack('azure').reduce(finish, initial())
  assert.equal(recommended({ ...done, focus: 'azure' }).track, 'azure')
})

test('Local dates handle New Year, leap days and daylight-saving transition weekends', () => {
  assert.equal(localDay(start), '2026-12-31')
  assert.equal(localDay(new Date(now + 1000)), '2027-01-01')
  assert.equal(localDay(offset(new Date(2024, 2, 1), -1)), '2024-02-29')
  for (const date of [new Date(2026, 2, 29), new Date(2026, 9, 25)]) {
    const late = new Date(date)
    late.setHours(23, 59)
    assert.equal(dayCard(date), dayCard(late))
    assert.notEqual(dayCard(date), dayCard(offset(late, 1)))
    assert.equal(localDay(offset(offset(date, -1), 1)), localDay(date))
  }
})

test('A streak includes yesterday until today is practiced and breaks after a missed day', () => {
  const tomorrow = new Date(now + 1000)
  let s = record(record(initial(), start), start)
  assert.equal(streak(s, start), 1)
  assert.equal(streak(s, tomorrow), 1)
  s = record(s, tomorrow)
  assert.deepEqual(s.days, { '2026-12-31': 2, '2027-01-01': 1 })
  assert.equal(streak(s, tomorrow), 2)
  assert.equal(streak(s, offset(tomorrow, 1)), 2)
  assert.equal(streak(s, offset(tomorrow, 2)), 0)
  assert.equal(streak(record(s, offset(tomorrow, 2)), offset(tomorrow, 2)), 1)
})

test('Good ratings at each due date increase the interval up to the cap, and a lapse restarts it', () => {
  let s = initial()
  let at = now
  for (const days of [1, 3, 7, 14, 30, 60, 120, 120]) {
    s = schedule(s, a.id, 'good', at)
    at += days * day
    assert.equal(s.reviews[a.id].due, at)
  }
  assert.equal(s.reviews[a.id].level, 7)
  const lapse = schedule(s, a.id, 'again', at)
  assert.deepEqual(lapse.reviews[a.id], { level: 0, due: at + 600_000 })
  assert.equal(s.reviews[a.id].level, 7)
  const recovered = schedule(lapse, a.id, 'good', at + 600_000)
  assert.equal(recovered.reviews[a.id].level, 1)
})

test('The review queue excludes new and future cards and includes the exact due instant, oldest first', () => {
  let s = schedule(initial(), a.id, 'easy', now)
  s = schedule(s, b.id, 'again', now)
  s = schedule(s, c.id, 'good', now)
  assert.deepEqual(s.reviews[a.id], { level: 2, due: now + 3 * day })
  assert.deepEqual(dueCards(s, now + 599_999), [])
  assert.deepEqual(dueCards(s, now + 600_000), [b])
  assert.deepEqual(dueCards(s, now + day), [b, c])
  assert.deepEqual(dueCards(s, now + 3 * day), [b, c, a])
})

test('An exported learning state restores personal settings, drafts, reviews, progress and missed tasks', () => {
  const state: State = {
    ...initial(), name: 'Ä'.repeat(32), goal: 12, focus: 'azure', last: devops.id,
    drafts: { [devops.id]: 'Übung\n'.padEnd(8000, 'ß') },
    bookmarks: { [c.id]: true, [b.id]: false },
  }
  const saved = schedule(assess(state, devops, 'lab', false, start), b.id, 'again', now)
  const restored = decode(JSON.stringify(saved))
  assert.deepEqual(restored, saved)
  assert.equal(nextStep(restored, devops), 'reading')
  assert.deepEqual(dueCards(restored, now + 600_000), [b])
  assert.equal(recommended(restored), devops)
})

test('Import rejects invalid settings, impossible dates, unknown references and invalid review data', () => {
  for (const text of ['{', 'null', '[]', '{}']) assert.throws(() => decode(text), text)
  const invalid = [
    { version: 2 }, { name: 'ü'.repeat(33) }, { goal: 4 }, { focus: 'unknown' }, { last: 'bad' },
    { days: { '2025-02-29': 1 } }, { days: { '2026-12-31': -1 } }, { days: { '2026-12-31': 1.1 } },
    { done: [] }, { done: { [everyday.id + '/lab']: true } }, { missed: { [keyFor(devops, 'lab')]: 'yes' } },
    { drafts: { [devops.id]: 'ü'.repeat(8001) } }, { drafts: { unknown: 'text' } },
    { bookmarks: { ['__proto__']: true } }, { bookmarks: { [a.id]: 1 } },
    { reviews: { missing: { due: now, level: 1 } } }, { reviews: { [a.id]: null } },
    ...[{ due: -1, level: 1 }, { due: 9e15, level: 1 }, { due: now, level: 8 }, { due: now, level: 1.5 }]
      .map(review => ({ reviews: { [a.id]: review } })),
  ]
  for (const patch of invalid) {
    assert.throws(() => decode(JSON.stringify({ ...initial(), ...patch })), JSON.stringify(patch).slice(0, 100))
  }
})
