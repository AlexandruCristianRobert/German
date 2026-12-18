import { decode, initial, storageKey, type State } from './learning'

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
type Snapshot = {
  state: State
  problem: 'storage' | 'conflict' | 'unreadable' | null
  recovery: string | null
}

// Keep the last observed bytes separate from the learner's current work.
// Storage events and React updates can arrive between file selection and import.
export class StudyPersistence {
  private saved: string | null | undefined // undefined means we could not read storage
  private dirty = false
  private readFailed = false
  private current: Snapshot = {state: initial(), problem: null, recovery: null}

  constructor(private readonly storage: () => StoragePort) {
    this.sync()
  }

  get snapshot() { return this.current }

  private fail(problem: NonNullable<Snapshot['problem']>) {
    if (this.current.problem !== problem) this.current = {...this.current, problem}
    return false
  }

  // Read the latest value, not a possibly outdated StorageEvent.newValue.
  sync() {
    let raw: string | null
    try { raw = this.storage().getItem(storageKey) }
    catch {
      if (!this.current.problem) {
        this.readFailed = true
        this.fail('storage')
      }
      return
    }
    if (this.readFailed) {
      this.readFailed = false
      if (!this.dirty && this.current.problem === 'storage') this.current = {...this.current, problem: null}
    }
    if (raw === this.saved) return
    if (this.dirty) { this.fail('conflict'); return }
    this.saved = raw
    try {
      this.current = {state: raw === null ? initial() : decode(raw), problem: null, recovery: null}
    } catch {
      // Do not overwrite or re-serialize even an empty or truncated payload.
      // Invalidate any open import preview even though the previous readable
      // work is still the best available version to display.
      this.current = {state: {...this.current.state}, problem: 'unreadable', recovery: raw}
    }
  }

  // Recheck after subscribing, then seed only a genuinely empty first visit.
  connect() {
    this.sync()
    if (this.saved === null && !this.dirty && !this.current.problem) {
      this.commit(this.current.state, JSON.stringify(this.current.state))
    }
  }

  private commit(data: State, text: string) {
    this.readFailed = false
    try {
      const store = this.storage()
      const before = store.getItem(storageKey)
      if (before !== this.saved && !(this.saved === undefined && before === null)) return this.fail('conflict')
      if (before !== text) {
        store.setItem(storageKey, text)
        // If verification itself fails, preserve the displayed copy until
        // the learner can save it. A later focus event must not replace it.
        this.dirty = true
        const after = store.getItem(storageKey)
        // Never roll back over an intervening write by a different tab.
        if (after !== text) return this.fail(after === before ? 'storage' : 'conflict')
      }
    } catch { return this.fail('storage') }
    this.saved = text
    this.dirty = false
    this.current = {state: data, problem: null, recovery: null}
    return true
  }

  // Keep ordinary edits available for download even if they cannot be saved.
  update(action: State | ((state: State) => State)) {
    const state = typeof action === 'function' ? action(this.current.state) : action
    if (state === this.current.state) return
    this.current = {...this.current, state}
    this.dirty = true
    if (this.current.recovery !== null) return
    try { this.commit(state, JSON.stringify(state)) }
    catch { this.fail('storage') }
  }

  // Replacement is different from typing. Never show an imported profile
  // until the exact payload is readable back, including for undo.
  restore(data: State, expected: State): boolean {
    if (this.current.state !== expected) return false
    try {
      const text = JSON.stringify(data)
      if (JSON.stringify(decode(text)) !== text) return false
      return this.commit(data, text)
    } catch { return false }
  }
}
