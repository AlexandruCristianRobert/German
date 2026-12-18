import assert from 'node:assert/strict'
import test from 'node:test'
import { decode, initial, storageKey, type State } from '../src/learning'
import { StudyPersistence } from '../src/persistence'

const original = {...initial(), name: 'Clara', drafts: {'code-01': 'Könntest du …'}}
const incoming = {...initial(), name: 'Alex', days: {'2028-02-29': 4}}
const remote = {...initial(), name: 'Kay', goal: 12}

function memory(raw: string | null = JSON.stringify(original)) {
  return {
    raw, writes: 0, readable: true, writable: true, ignoreWrites: false,
    afterWrite: undefined as (() => void) | undefined,
    getItem(key: string) {
      assert.equal(key, storageKey)
      if (!this.readable) throw Error('Storage unavailable')
      return this.raw
    },
    setItem(key: string, value: string) {
      assert.equal(key, storageKey)
      if (!this.writable) throw Error('Quota exceeded')
      this.writes++
      if (!this.ignoreWrites) this.raw = value
      this.afterWrite?.()
    },
  }
}

test('A fresh profile is seeded only on connection and fresh data arriving before connection wins', () => {
  const empty = memory(null)
  const first = new StudyPersistence(() => empty)
  assert.equal(empty.writes, 0)
  first.connect()
  first.connect()
  assert.equal(empty.writes, 1)
  assert.deepEqual(decode(empty.raw!), initial())
  const shared = memory(null)
  const second = new StudyPersistence(() => shared)
  shared.raw = JSON.stringify(remote)
  second.connect()
  assert.equal(shared.writes, 0)
  assert.deepEqual(second.snapshot.state, remote)
  const active = second.snapshot
  second.sync()
  second.update(state => state)
  assert.equal(second.snapshot, active)
  shared.raw = null
  second.sync()
  assert.deepEqual(second.snapshot.state, initial())
  assert.equal(shared.writes, 0)
})

test('A verified restore preserves object identity and permits undo only while unchanged', () => {
  const disk = memory()
  const profile = new StudyPersistence(() => disk)
  const before = profile.snapshot.state
  let visibleDuringWrite: State | undefined
  disk.afterWrite = () => { visibleDuringWrite = profile.snapshot.state }
  assert.ok(profile.restore(incoming, before))
  assert.equal(visibleDuringWrite, before)
  assert.equal(profile.snapshot.state, incoming)
  assert.deepEqual(decode(disk.raw!), incoming)
  profile.sync()
  assert.ok(profile.restore(before, incoming))
  assert.equal(profile.snapshot.state, before)
  assert.deepEqual(decode(disk.raw!), original)
  assert.ok(profile.restore(incoming, before))
  profile.update(s => ({...s, goal: 8}))
  assert.equal(profile.restore(before, incoming), false)
  assert.equal(profile.snapshot.state.goal, 8)
  assert.equal(decode(disk.raw!).goal, 8)
})

test('Validation and storage failures leave the original profile readable and retryable', () => {
  const disk = memory()
  const profile = new StudyPersistence(() => disk)
  const before = profile.snapshot.state
  assert.equal(profile.restore({...incoming, goal: -1}, before), false)
  assert.equal(disk.writes, 0)
  disk.writable = false
  assert.equal(profile.restore(incoming, before), false)
  assert.equal(profile.snapshot.problem, 'storage')
  assert.equal(profile.snapshot.state, before)
  assert.deepEqual(decode(disk.raw!), original)
  disk.writable = true
  disk.ignoreWrites = true
  assert.equal(profile.restore(incoming, before), false)
  assert.equal(profile.snapshot.state, before)
  disk.ignoreWrites = false
  disk.readable = false
  assert.equal(profile.restore(incoming, before), false)
  assert.equal(disk.writes, 1)
  disk.readable = true
  assert.ok(profile.restore(incoming, before))
  assert.equal(profile.snapshot.problem, null)
  assert.equal(profile.snapshot.state, incoming)
})

test('A lost verification read cannot silently switch the live profile on the next focus event', () => {
  const disk = memory()
  const profile = new StudyPersistence(() => disk)
  const before = profile.snapshot.state
  disk.afterWrite = () => { disk.readable = false }
  assert.equal(profile.restore(incoming, before), false)
  assert.equal(profile.snapshot.problem, 'storage')
  disk.readable = true
  profile.sync()
  assert.equal(profile.snapshot.state, before)
  assert.equal(disk.writes, 1)
})

test('A stale preview cannot replace changes from another tab before or after a storage event', () => {
  for (const received of [true, false]) {
    const disk = memory()
    const profile = new StudyPersistence(() => disk)
    const preview = profile.snapshot.state
    disk.raw = JSON.stringify(remote)
    if (received) profile.sync()
    assert.equal(profile.restore(incoming, preview), false)
    assert.equal(disk.writes, 0)
    assert.deepEqual(decode(disk.raw), remote)
    profile.sync()
    assert.deepEqual(profile.snapshot.state, remote)
    assert.ok(profile.restore(incoming, profile.snapshot.state))
  }
})

test('If another tab wins during verification, there is no rollback over its data', () => {
  const disk = memory()
  const profile = new StudyPersistence(() => disk)
  const before = profile.snapshot.state
  disk.afterWrite = () => { disk.raw = JSON.stringify(remote) }
  assert.equal(profile.restore(incoming, before), false)
  assert.equal(profile.snapshot.problem, 'conflict')
  assert.equal(profile.snapshot.state, before)
  assert.equal(disk.writes, 1)
  assert.deepEqual(decode(disk.raw!), remote)
})

test('Unsaved edits survive incoming writes and later actions use the latest in-memory draft', () => {
  const disk = memory()
  const profile = new StudyPersistence(() => disk)
  disk.writable = false
  profile.update(s => ({...s, name: 'Luise'}))
  assert.equal(profile.snapshot.problem, 'storage')
  assert.equal(profile.snapshot.state.name, 'Luise')
  disk.writable = true
  disk.raw = JSON.stringify(remote)
  profile.sync()
  assert.equal(profile.snapshot.problem, 'conflict')
  profile.update(s => ({...s, name: s.name + ' M.'}))
  assert.equal(profile.snapshot.state.name, 'Luise M.')
  assert.deepEqual(profile.snapshot.state.drafts, original.drafts)
  assert.equal(profile.restore(incoming, profile.snapshot.state), false)
  assert.equal(disk.writes, 0)
  assert.deepEqual(decode(disk.raw), remote)
})

test('Ordinary edits can recover from a temporary quota failure when the underlying profile did not change', () => {
  const disk = memory()
  const profile = new StudyPersistence(() => disk)
  disk.writable = false
  profile.update(s => ({...s, goal: 8}))
  profile.sync()
  disk.writable = true
  profile.update(s => ({...s, name: 'Paula'}))
  assert.equal(profile.snapshot.problem, null)
  assert.deepEqual(decode(disk.raw!), {...original, goal: 8, name: 'Paula'})
})

test('Unreadable data is recoverable byte for byte and cannot be overwritten by ordinary edits', () => {
  for (const raw of ['', ' \n{"version":1,"name":"Ö', '{"version":87}', 'kein JSON']) {
    const disk = memory(raw)
    const profile = new StudyPersistence(() => disk)
    profile.connect()
    assert.equal(profile.snapshot.problem, 'unreadable')
    assert.equal(profile.snapshot.recovery, raw)
    profile.update(s => ({...s, name: 'Im Tab'}))
    profile.sync()
    assert.equal(profile.snapshot.state.name, 'Im Tab')
    assert.equal(disk.raw, raw)
    assert.equal(disk.writes, 0)
    disk.writable = false
    assert.equal(profile.restore(incoming, profile.snapshot.state), false)
    assert.equal(profile.snapshot.recovery, raw)
    disk.writable = true
    assert.ok(profile.restore(incoming, profile.snapshot.state))
    assert.deepEqual(profile.snapshot, {state: incoming, recovery: null, problem: null})
    assert.deepEqual(decode(disk.raw!), incoming)
  }
})

test('A damaged cross-tab update keeps the prior readable draft and invalidates any import preview', () => {
  const disk = memory()
  const profile = new StudyPersistence(() => disk)
  const preview = profile.snapshot.state
  disk.raw = '{"bad":'
  profile.sync()
  assert.deepEqual(profile.snapshot.state, original)
  assert.equal(profile.snapshot.recovery, disk.raw)
  assert.equal(profile.restore(incoming, preview), false)
  assert.equal(disk.writes, 0)
  assert.ok(profile.restore(incoming, profile.snapshot.state))
})

test('An unavailable storage getter is distinct from an empty profile', () => {
  const disk = memory()
  let available = false
  const profile = new StudyPersistence(() => {
    if (!available) throw Error('Blocked')
    return disk
  })
  profile.connect()
  assert.equal(profile.snapshot.problem, 'storage')
  assert.equal(profile.snapshot.recovery, null)
  profile.update(incoming)
  available = true
  profile.sync()
  assert.equal(profile.snapshot.problem, 'conflict')
  assert.equal(profile.snapshot.state, incoming)
  assert.deepEqual(decode(disk.raw!), original)
  assert.equal(disk.writes, 0)
})

test('A transient read failure clears without losing identity, masking write problems or skipping a fresh install', () => {
  for (const raw of [null, JSON.stringify(original)]) {
    const disk = memory(raw)
    const profile = new StudyPersistence(() => disk)
    const before = profile.snapshot.state
    disk.readable = false
    profile.sync()
    assert.equal(profile.snapshot.problem, 'storage')
    disk.readable = true
    profile.connect()
    assert.equal(profile.snapshot.problem, null)
    assert.equal(profile.snapshot.state, before)
    assert.equal(disk.writes, raw === null ? 1 : 0)
    disk.writable = false
    profile.update(incoming)
    disk.readable = false
    profile.sync()
    disk.readable = true
    profile.sync()
    assert.equal(profile.snapshot.problem, 'storage')
    assert.equal(profile.snapshot.state, incoming)
  }
})
