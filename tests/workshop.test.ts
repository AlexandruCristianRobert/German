import assert from 'node:assert/strict'
import test from 'node:test'
import { findLesson } from '../src/content'
import { challenges, dailyCredits, solved, type Selection } from '../src/workshopLogic'

const [shipping, reservations, mailing, snapshot, archive] = challenges

test('every code workshop has a matching lesson, failing starter and solvable review', () => {
  assert.equal(new Set(challenges.map(c => c.lesson)).size, challenges.length)
  for (const item of challenges) {
    const lesson = findLesson(item.lesson)
    assert.equal(lesson?.track, 'code')
    assert.ok(lesson?.lab)
    assert.equal(item.review.sentence.split('___').length, 2)
    assert.ok(item.run(item.start).some(t => !t.ok))
    assert.ok(!solved(item, item.start, item.review.answers[0]))
    assert.ok(!solved(item, item.solution, ''))
    assert.ok(!solved(item, item.solution, 'nicht passend'))
    for (const answer of item.review.answers) {
      assert.ok(solved(item, item.solution, '  ' + answer.toLocaleUpperCase('de') + '  '))
    }
    assert.throws(() => item.run([-1, 0]), RangeError)
    assert.throws(() => item.run([0, 100]), RangeError)
  }
})

test('all offered programs are executable, deterministic, and exactly the displayed solution passes every case', () => {
  for (const item of challenges) {
    const [left, right] = item.fields
    const passing: Selection[] = []
    const expected = item.run(item.solution).map(t => t.expected)
    const outputs = new Set<string>()
    for (const [i, a] of left.choices.entries()) {
      for (const [j, b] of right.choices.entries()) {
        const input: Selection = [i, j]
        assert.deepEqual(item.fragments(input), [a, b])
        const results = item.run(input)
        assert.ok(results.length >= 4)
        assert.deepEqual(results, item.run(input))
        assert.deepEqual(results.map(t => t.expected), expected)
        if (results.every(t => t.ok)) passing.push(input)
        outputs.add(JSON.stringify(results.map(t => t.actual)))
      }
    }
    assert.ok(outputs.size >= 3, item.title)
    assert.deepEqual(passing, [item.solution], item.title)
  }
})

test('shipping distinguishes numeric zero from absent data and actually uses the selected fallback', () => {
  assert.deepEqual(shipping.run(shipping.start).map(r => r.actual), ['5', '4', '5', '5'])
  assert.deepEqual(shipping.run([2, 2]).map(r => r.actual), ['0', '4', '7', '7'])
  assert.deepEqual(shipping.run(shipping.solution).map(r => r.actual), ['0', '4', '5', '5'])
})

test('joining and counting are separate choices with distinct effects on missing reservations', () => {
  assert.deepEqual(reservations.run(reservations.start).map(r => r.actual), ['2', '1', 'Zeile fehlt', 'Zeile fehlt'])
  assert.deepEqual(reservations.run([0, 0]).map(r => r.actual), ['2', '1', '1', '1'])
  assert.deepEqual(reservations.run([2, 0]).map(r => r.actual), ['1', '1', '0', '0'])
  assert.deepEqual(reservations.run(reservations.solution).map(r => r.actual), ['2', '1', '0', '0'])
})

test('the Python filter respects the input order, duplicates and membership', () => {
  assert.equal(mailing.run([0, 1])[0].actual, '[2, 8, 8]')
  assert.equal(mailing.run([1, 0])[0].actual, '[3, 5]')
  assert.equal(mailing.run([2, 1])[1].actual, '[2, 4, 1]')
  assert.equal(mailing.run(mailing.solution)[0].actual, '[8, 8, 2]')
})

test('the C# simulation appends before evaluating lazy queries, but after a snapshot', () => {
  assert.equal(snapshot.run([1, 0])[0].actual, '[2, 4, 6]')
  assert.equal(snapshot.run([1, 1])[0].actual, '[2]')
  assert.equal(snapshot.run([1, 1])[1].actual, '[8]')
  assert.equal(snapshot.run([0, 2])[0].actual, '[3]')
  assert.equal(snapshot.run(snapshot.solution)[0].actual, '[2, 4]')
})

test('SQL cursor tests detect a repeated last row and the wrong same-day ordering', () => {
  assert.equal(archive.run([2, 1])[0].actual, '[9, 8]')
  assert.equal(archive.run([0, 0])[0].actual, '[7, 8]')
  assert.deepEqual(archive.run(archive.solution).map(r => r.actual), ['[8, 7]', '[6, 5]', '[4, 3]', '[]'])
})

test('daily credit requires both steps, survives a reload, and renews at local midnight', () => {
  const values = new Map<string, string>()
  const storage = () => ({
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
  })
  const day = new Date(2026, 11, 31, 23, 59, 59)
  const next = new Date(day.getTime() + 1000)
  const ledger = dailyCredits(storage)
  const answer = shipping.review.answers[0]
  assert.equal(ledger.submit(shipping, shipping.start, answer, day), 'retry')
  assert.equal(ledger.submit(shipping, shipping.solution, 'x', day), 'retry')
  assert.equal(values.size, 0)
  assert.equal(ledger.submit(shipping, shipping.solution, answer, day), 'credited')
  assert.equal(ledger.submit(shipping, shipping.solution, answer, day), 'practiced')
  const reloaded = dailyCredits(storage)
  assert.ok(reloaded.done(shipping, day))
  assert.ok(!reloaded.done(reservations, day))
  assert.equal(reloaded.submit(shipping, shipping.solution, answer, day), 'practiced')
  assert.equal(reloaded.submit(shipping, shipping.solution, answer, next), 'credited')
  assert.equal(values.size, 1)
})

test('blocked storage still allows practice without double counting in memory', () => {
  const ledger = dailyCredits(() => { throw new Error('Storage disabled') })
  const date = new Date(2026, 11, 18)
  const answer = archive.review.answers[0]
  assert.equal(ledger.submit(archive, archive.solution, answer, date), 'credited')
  assert.equal(ledger.submit(archive, archive.solution, answer, date), 'practiced')
})
