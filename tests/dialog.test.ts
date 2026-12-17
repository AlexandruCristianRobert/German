import test from 'node:test'
import assert from 'node:assert/strict'
import { findLesson, lessons, trackKeys } from '../src/content'
import { dialogs } from '../src/content/dialogs'
import { prepareDialog, takeDialog } from '../src/dialogBridge'
import { dialogLessons } from '../src/dialogIndex'
import { fileName, finishDialog, roleKey, type Response, type Role } from '../src/dialogLogic'
import { decode, initial, localDay } from '../src/learning'

const tonight = new Date(2026, 11, 31, 23, 59)
const tomorrow = new Date(2027, 0, 1, 0, 1)
const day = localDay(tonight)
const [first, other] = dialogs
const privateText = 'Mein persönlicher Probesatz'
const roles = [0, 1] as const
function replies(role: Role, confident = 2): Response[] {
  return [0, 1, 2].map(i => ({
    index: 2 * i + role, text: privateText + ' ' + i, confident: i < confident,
  }))
}

test('each path offers five different six-turn scenes with playable roles and complete speaking prompts', () => {
  assert.equal(dialogs.length, 15)
  assert.equal(new Set(dialogs.map(d => d.lesson)).size, 15)
  assert.deepEqual([...dialogLessons].sort(), dialogs.map(d => d.lesson).sort())
  for (const track of trackKeys) {
    assert.equal(dialogs.filter(d => findLesson(d.lesson)?.track === track).length, 5)
  }
  const recordings = new Set<string>()
  for (const scene of dialogs) {
    assert.ok(scene.title.trim() && scene.scene.trim(), scene.lesson)
    assert.equal(scene.roles.length, 2)
    assert.ok(scene.roles.every(r => r.trim()) && scene.roles[0] !== scene.roles[1])
    assert.equal(scene.lines.length, 6)
    for (const [index, line] of scene.lines.entries()) {
      const file = fileName(scene.lesson, index)
      assert.equal(file, scene.lesson + '-dialog-' + index + '.mp3')
      recordings.add(file)
      const words = line.text.trim().split(/\s+/u).length
      assert.ok(words >= 10 && words <= 26, file)
      assert.match(line.text, /^[\p{L} ,.!?]+[.!?]$/u, file)
      assert.ok(line.goal.trim() && line.tip.trim(), file)
      assert.ok(!line.goal.includes(line.text), file)
      assert.match(line.hint, /^.+…$/u, file)
      const stem = line.hint.slice(0, -1).trimEnd()
      assert.ok(line.text.startsWith(stem) && stem.length < line.text.length, file)
    }
  }
  assert.equal(recordings.size, 90)
})

test('both roles in all scenes award independent credit and the backup contains only dates and confidence counts', () => {
  const prior = initial()
  let state = prior
  const expected: Record<string, { day: string; confident: number }> = {}
  for (const scene of dialogs) {
    for (const role of roles) {
      const answers = replies(role, role + 1)
      // A spoken turn with no typed response is a valid turn.
      answers[1].text = ''
      const previous = structuredClone(answers)
      state = finishDialog(state, scene, role, answers, tonight)
      assert.deepEqual(answers, previous)
      const key = roleKey(scene.lesson, role)
      assert.equal(key, scene.lesson + '/' + role)
      expected[key] = { day, confident: role + 1 }
      assert.equal(takeDialog(scene.lesson), '', 'finishing alone must not prepare a tutor draft')
    }
  }
  assert.deepEqual(prior, initial())
  assert.deepEqual(state, { ...initial(), days: { [day]: 30 }, dialogs: expected })
  const backup = JSON.stringify(state)
  assert.ok(!backup.includes(privateText))
  assert.deepEqual(decode(backup), state)
  assert.deepEqual(decode(JSON.stringify(initial())), initial())
})

test('repeating a role keeps the best score for that day and allows a new score after local midnight', () => {
  const key = roleKey(first.lesson, 1)
  const low = finishDialog(initial(), first, 1, replies(1, 1), tonight)
  const improved = finishDialog(low, first, 1, replies(1, 3), tonight)
  const retry = finishDialog(improved, first, 1, replies(1, 0), tonight)
  assert.deepEqual(low.dialogs?.[key], { day, confident: 1 })
  assert.deepEqual(retry.dialogs?.[key], { day, confident: 3 })
  assert.deepEqual(retry.days, { [day]: 1 })
  const next = finishDialog(decode(JSON.stringify(retry)), first, 1, replies(1, 0), tomorrow)
  assert.deepEqual(next.dialogs?.[key], { day: localDay(tomorrow), confident: 0 })
  assert.deepEqual(next.days, { [day]: 1, [localDay(tomorrow)]: 1 })
})

test('skipped, repeated, out-of-order, extra or other-role turns earn no credit', () => {
  const state = initial()
  for (const role of roles) {
    const [a, b, c] = replies(role)
    const sparse = new Array<Response>(3)
    sparse[0] = a
    sparse[2] = c
    const ungraded = { index: b.index, text: b.text } as Response
    const invalid = [[], [a], [a, c], sparse, [a, ungraded, c], [a, b, b], [c, a, b], [a, b, c, c],
      [a, b, { ...c, index: 6 }], replies(role === 0 ? 1 : 0)]
    for (const attempt of invalid) {
      assert.equal(finishDialog(state, first, role, attempt, tonight), state)
    }
  }
  assert.deepEqual(state, initial())
})

test('malformed dialogue backups reject invalid keys, impossible dates and out-of-range confidence', () => {
  const entry = { day, confident: 3 }
  const key = roleKey(first.lesson, 0)
  const invalid = [
    null, [], 'bad data', { [first.lesson]: entry }, { 'unknown/0': entry },
    { [first.lesson + '/2']: entry }, { [first.lesson + '/0/1']: entry },
    { [key]: null }, { [key]: { day } }, { [key]: { confident: 1 } },
    { [key]: { ...entry, day: '2026-02-29' } }, { [key]: { ...entry, day: tonight.toISOString() } },
    ...[-1, 1.5, 4, '2', true].map(confident => ({ [key]: { day, confident } })),
  ]
  for (const value of invalid) {
    assert.throws(() => decode(JSON.stringify({ ...initial(), dialogs: value })), /Ungültige Sicherung/)
  }
})

test('backups reject lessons without a dialogue and extra learner text in role records', () => {
  const missing = lessons.find(l => !dialogs.some(d => d.lesson === l.id))
  assert.ok(missing)
  const entry = { day, confident: 2 }
  const valid = { [roleKey(first.lesson, 1)]: entry }
  const invalid = [
    { ...valid, [roleKey(missing.id, 0)]: entry },
    { ...valid, [roleKey(first.lesson, 0)]: { ...entry, text: privateText } },
    { ...valid, [roleKey(other.lesson, 1)]: { ...entry, answers: replies(1) } },
  ]
  for (const value of invalid) {
    assert.throws(() => decode(JSON.stringify({ ...initial(), dialogs: value })), /Ungültige Sicherung/)
  }
})

test('a tutor draft uses the chosen perspective, includes only nonempty attempts and can be consumed once', () => {
  for (const role of roles) {
    const answers = replies(role)
    answers[1].text = ' \n '
    const original = structuredClone(answers)
    prepareDialog(first, role, answers)
    assert.deepEqual(answers, original)
    const message = takeDialog(first.lesson)
    assert.ok(message.includes(first.scene))
    assert.ok(message.includes('Meine Rolle: ' + first.roles[role]))
    assert.ok(message.includes('Deine Rolle: ' + first.roles[1 - role]))
    for (const [index, line] of first.lines.entries()) {
      const answer = answers.find(a => a.index === index)
      assert.equal(message.includes(line.goal), Boolean(answer?.text.trim()))
      if (answer?.text.trim()) assert.ok(message.includes(answer.text))
      assert.ok(!message.includes(line.text))
    }
    assert.equal(takeDialog(first.lesson), '')
  }
})

test('drafts never cross lessons, a mismatched request clears the handoff and a new scene replaces any pending draft', () => {
  prepareDialog(first, 0, replies(0))
  assert.equal(takeDialog(other.lesson), '')
  assert.equal(takeDialog(first.lesson), '')
  prepareDialog(first, 1, replies(1))
  const spoken = replies(0).map(answer => ({ ...answer, text: '' }))
  prepareDialog(other, 0, spoken)
  const message = takeDialog(other.lesson)
  assert.ok(message.includes(other.scene))
  assert.ok(!message.includes(privateText) && !message.includes(first.scene))
  assert.ok(!message.includes('Mein Versuch'))
  assert.equal(takeDialog(first.lesson), '')
  assert.equal(takeDialog(other.lesson), '')
})

test('all scenes and roles fit the tutor editor even after three full-length written replies', () => {
  for (const scene of dialogs) {
    for (const role of roles) {
      const attempts = replies(role).map(a => ({ ...a, text: a.text.padEnd(700, 'ä') }))
      prepareDialog(scene, role, attempts)
      const draft = takeDialog(scene.lesson)
      assert.ok(draft.length <= 8_000, scene.lesson)
      for (const attempt of attempts) assert.ok(draft.includes(attempt.text))
    }
  }
})
