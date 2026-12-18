import test from 'node:test'
import assert from 'node:assert/strict'
import {initial, localDay, record} from '../src/learning'
import {NotebookStore, sameNote, type Note} from '../src/notebookStore'

const key = 'sprachwerk.notebook.v1'
const berlin: Note = {original: 'Ich bin im Berlin.', correction: 'Ich bin in Berlin.', explanation: 'Berlin steht hier ohne Artikel.'}
const second: Note = {...berlin, original: 'Ich bin beim Berlin.'}
const start = new Date(2026, 11, 17, 23, 45)
const minute = 60_000
const day = localDay(start)
const review = {day, level: 1, due: start.getTime() + 86400000}
type Options = ConstructorParameters<typeof NotebookStore>[0]

class Memory {
  raw: string | null
  writes = 0
  constructor(notes?: Note[]) { this.raw = notes ? JSON.stringify(notes, null, 2) : null }
  getItem(name: string) { assert.equal(name, key); return this.raw }
  setItem(name: string, value: string) { assert.equal(name, key); this.raw = value; this.writes++ }
}

function openTab(storage: Memory, lock?: Options['lock']) {
  let current = {notes: [] as Note[], unavailable: false}
  let profile = initial()
  let now = start
  const book = new NotebookStore({
    storage: () => storage, lock, now: () => now,
    credit: time => { profile = record(profile, time) },
  }, view => { current = view })
  book.refresh()
  return {
    book,
    get notes() { return current.notes },
    get unavailable() { return current.unavailable },
    get profile() { return profile },
    after(minutes: number) { now = new Date(start.getTime() + minutes * minute) },
  }
}

test('opening missing and legacy notebooks never rewrites storage, even after refresh', async () => {
  const empty = new Memory()
  const first = openTab(empty)
  assert.deepEqual(first.notes, [])
  assert.equal(empty.raw, null)
  const storage = new Memory([berlin, second])
  const raw = storage.raw
  const tab = openTab(storage)
  tab.book.refresh()
  assert.equal(storage.raw, raw)
  assert.equal(storage.writes, 0)
  assert.equal(tab.unavailable, false)
  assert.deepEqual(tab.notes, [berlin, second])
  assert.equal(sameNote(berlin, second), false)
  assert.equal(sameNote(berlin, {...berlin, correction: 'Berlin ist mein Ziel.'}), false)
  assert.equal(sameNote({...berlin, review, explanation: ''}, berlin), true)
  await tab.book.forget(tab.notes[0])
  assert.deepEqual(tab.notes, [second])
  await tab.book.save(berlin)
  assert.deepEqual(tab.notes, [berlin, second])
  assert.deepEqual(tab.profile, initial())
})

test('a repeated save preserves the current schedule and a fresh save cannot manufacture one', async () => {
  const storage = new Memory([{...berlin, review}])
  const tab = openTab(storage)
  await tab.book.save({...second, review: {...review, level: 7}})
  assert.deepEqual(tab.notes, [{...berlin, review}])
  await tab.book.save(second)
  assert.deepEqual(tab.notes, [second, {...berlin, review}])
  const replacement = {...berlin, explanation: 'Kein Artikel vor dem Städtenamen.'}
  await tab.book.save(replacement)
  assert.deepEqual(tab.notes, [{...replacement, review}, second])
  await tab.book.save({...replacement, review: {...review, level: 7}})
  assert.deepEqual(JSON.parse(storage.raw!), [{...replacement, review}, second])
  assert.deepEqual(tab.profile.days, {})
})

test('successful reviews record only daily counts in the portable profile, including early reviews after midnight', async () => {
  const storage = new Memory([berlin, second])
  const tab = openTab(storage)
  assert.equal(await tab.book.rate(tab.notes[0], 'good'), 'saved')
  assert.deepEqual(tab.notes, [{...berlin, review}, second])
  assert.deepEqual(tab.profile, {...initial(), days: {[day]: 1}})
  assert.equal(await tab.book.rate(tab.notes[0], 'easy'), 'saved')
  assert.deepEqual(tab.notes[0].review, review)
  assert.equal(await tab.book.rate(tab.notes[1], 'easy'), 'saved')
  assert.deepEqual(tab.notes[1].review, {level: 2, due: start.getTime() + 3 * 86400000, day})
  assert.deepEqual(tab.profile.days, {[day]: 2})
  tab.after(16)
  assert.equal(await tab.book.rate(tab.notes[0], 'good'), 'saved')
  assert.deepEqual(tab.notes[0].review, {...review, day: '2026-12-18'})
  assert.deepEqual(tab.profile, {...initial(), days: {[day]: 2, '2026-12-18': 1}})
  const reopened = openTab(storage)
  reopened.after(19)
  assert.equal(await reopened.book.rate(reopened.notes[0], 'good'), 'saved')
  assert.deepEqual(reopened.profile, initial())
})

test('a lapse moves a future review earlier and a ten-minute retry does not pay twice', async () => {
  const tab = openTab(new Memory([berlin]))
  await tab.book.rate(berlin, 'good')
  tab.after(1)
  await tab.book.rate(tab.notes[0], 'again')
  const lapse = {level: 0, due: start.getTime() + 11 * minute, day}
  assert.deepEqual(tab.notes[0].review, lapse)
  tab.after(5)
  await tab.book.rate(tab.notes[0], 'again')
  await tab.book.rate(tab.notes[0], 'easy')
  assert.deepEqual(tab.notes[0].review, lapse)
  tab.after(11)
  await tab.book.rate(tab.notes[0], 'good')
  assert.deepEqual(tab.notes[0].review, {...review, due: review.due + 11 * minute})
  assert.deepEqual(tab.profile.days, {[day]: 1})
})

test('a lock waiter checks the actual saved schedule before rating or removing a stale version', async () => {
  const storage = new Memory([berlin])
  let release!: () => void
  const ready = new Promise<void>(resolve => { release = resolve })
  const calls: string[] = []
  const first = openTab(storage, async (name, apply) => {
    calls.push(name)
    await ready
    return apply()
  })
  const other = openTab(storage)
  const shown = first.notes[0]
  const pending = first.book.rate(shown, 'again')
  assert.equal(storage.writes, 0)
  await other.book.rate(other.notes[0], 'good')
  release()
  assert.equal(await pending, 'stale')
  assert.deepEqual(first.notes, [{...berlin, review}])
  await first.book.forget(shown)
  assert.deepEqual(first.notes, other.notes)
  assert.deepEqual(calls, [key, key])
  assert.equal(storage.writes, 1)
  assert.deepEqual(other.profile.days, {[day]: 1})
  assert.deepEqual(first.profile.days, {})
})

test('stale reviews never reinstate deleted entries, and unrelated changes survive', async () => {
  const storage = new Memory([berlin, second])
  const tab = openTab(storage)
  const old = tab.notes[0]
  const other = openTab(storage)
  await other.book.forget(old)
  await tab.book.save(old)
  assert.equal(await tab.book.rate(old, 'easy'), 'stale')
  assert.deepEqual(tab.notes, [second])
  assert.deepEqual(tab.profile.days, {})
  await other.book.save({...berlin, explanation: 'Eine andere Erläuterung.'})
  assert.equal(await tab.book.rate(old, 'easy'), 'stale')
  assert.equal(await tab.book.rate(second, 'good'), 'saved')
  assert.deepEqual(tab.notes, [other.notes[0], {...second, review}])
  assert.deepEqual(tab.profile.days, {[day]: 1})
})

test('malformed notebooks cannot be overwritten by save, forget or review', async () => {
  for (const raw of [
    '', 'null', '[', '{}', '[1]', JSON.stringify([berlin, berlin]),
    ...[
      {original: 42}, {correction: undefined}, {explanation: null}, {transcript: 'privat'}, {review: null},
      ...[{level: -1}, {level: 8}, {level: 1.5}, {day: '2026-02-29'}, {day: 1}, {day: undefined},
        {due: -1}, {due: 1.2}, {due: 8640000000000000}, {due: 'morgen'}, {extra: 'x'}]
        .map(fields => ({review: {...review, ...fields}})),
    ].map(fields => JSON.stringify([{...berlin, ...fields}])),
  ]) {
    const storage = new Memory([berlin])
    const tab = openTab(storage)
    storage.raw = raw
    assert.equal(await tab.book.rate(berlin, 'good'), 'error')
    tab.book.refresh()
    assert.equal(tab.unavailable, true)
    assert.deepEqual(tab.notes, [])
    await tab.book.save(second)
    await tab.book.forget(berlin)
    assert.equal(storage.raw, raw)
    assert.equal(storage.writes, 0)
    assert.deepEqual(tab.profile.days, {})
    storage.raw = JSON.stringify([berlin])
    tab.book.refresh()
    assert.equal(tab.unavailable, false)
    assert.deepEqual(tab.notes, [berlin])
  }
})

test('blocked storage, a failed lock and an unverified write do not award a review', async () => {
  for (const failure of ['read', 'write', 'silent', 'lock']) {
    const storage = new Memory([berlin])
    const raw = storage.raw
    const tab = openTab(storage, failure === 'lock' ? async () => { throw Error('locks') } : undefined)
    if (failure === 'read') storage.getItem = () => { throw Error('blocked') }
    if (failure === 'write') storage.setItem = () => { throw Error('quota') }
    if (failure === 'silent') storage.setItem = () => {}
    assert.equal(await tab.book.rate(berlin, 'good'), 'error')
    assert.equal(storage.raw, raw)
    assert.equal(tab.unavailable, true)
    assert.deepEqual(tab.profile.days, {})
  }
})

test('a concurrent write detected before committing without Web Locks wins', async () => {
  const storage = new Memory([berlin])
  const tab = openTab(storage)
  let reads = 0
  storage.getItem = () => {
    if (++reads === 2) storage.raw = JSON.stringify([second])
    return storage.raw
  }
  assert.equal(await tab.book.rate(berlin, 'good'), 'stale')
  assert.deepEqual(tab.notes, [second])
  assert.equal(storage.writes, 0)
  assert.deepEqual(tab.profile.days, {})
})
