import { useEffect, useState } from 'react'
import { localDay, nextReview, record, type Rating } from './learning'
import { useStudy } from './store'

export type Note = {
  original: string
  correction: string
  explanation: string
  review?: {level: number; due: number; day: string}
}

const notebookKey = 'sprachwerk.notebook.v1'
type Result = 'saved' | 'stale' | 'error'
type Change =
  | {type: 'save'; item: Note; known: boolean}
  | {type: 'forget'; item: Note}
  | {type: 'rate'; item: Note; rating: Rating}
type View = {notes: Note[]; unavailable: boolean}
type Dependencies = {
  storage: () => Pick<Storage, 'getItem' | 'setItem'>
  credit: (now: Date) => void
  now?: () => Date
  lock?: (name: string, write: () => Result) => Promise<Result>
}

export function sameNote(a: Note, b: Pick<Note, 'original' | 'correction'>) {
  return a.original === b.original && a.correction === b.correction
}

function sameVersion(a: Note, b: Note) {
  return sameNote(a, b) && a.explanation === b.explanation &&
    a.review?.level === b.review?.level && a.review?.due === b.review?.due && a.review?.day === b.review?.day
}

function validNote(value: unknown): value is Note {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const n = value as Note
  if (![n.original, n.correction, n.explanation].every(v => typeof v === 'string') ||
      Object.keys(n).some(k => !['original', 'correction', 'explanation', 'review'].includes(k))) return false
  const r = n.review
  return r === undefined || (!!r && typeof r === 'object' && !Array.isArray(r) && Object.keys(r).length === 3 &&
    Number.isInteger(r.level) && r.level >= 0 && r.level <= 7 &&
    Number.isSafeInteger(r.due) && r.due >= 0 && r.due < 8640000000000000 &&
    typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) && localDay(new Date(r.day + 'T12:00:00')) === r.day)
}

function decode(raw: string | null): Note[] {
  if (raw === null) return []
  const notes: unknown = JSON.parse(raw)
  if (!Array.isArray(notes)) throw Error('notebook')
  const seen = new Set<string>()
  for (const note of notes) {
    if (!validNote(note)) throw Error('note')
    const identity = JSON.stringify([note.original, note.correction])
    if (seen.has(identity)) throw Error('duplicate')
    seen.add(identity)
  }
  return notes
}

// Keep the notebook separate from the portable study profile. The only
// information passed to the profile is the local time of a first review.
export class NotebookStore {
  private notes: Note[] = []
  constructor(private readonly io: Dependencies, private readonly display: (view: View) => void) {}

  private show(notes: Note[], unavailable = false) {
    this.notes = notes
    this.display({notes, unavailable})
  }

  refresh = () => {
    try { this.show(decode(this.io.storage().getItem(notebookKey))) }
    catch { this.show([], true) }
  }

  // Read inside the lock. A still-open exercise may belong to a note that
  // another tab has already deleted or reviewed while this tab was waiting.
  private apply(change: Change): Result {
    const store = this.io.storage()
    const raw = store.getItem(notebookKey)
    const latest = decode(raw)
    const {item} = change
    if (!validNote(item)) throw Error('note')
    const index = latest.findIndex(n => sameNote(n, item))
    const old = latest[index]
    if (change.type === 'save' ? !old && (change.known || !!item.review) : !old || !sameVersion(old, item)) {
      this.show(latest)
      return 'stale'
    }

    let credit: Date | undefined
    if (change.type === 'rate') {
      if (!['again', 'good', 'easy'].includes(change.rating)) throw Error('rating')
      const now = this.io.now?.() ?? new Date()
      const day = localDay(now)
      const {level, due} = nextReview(old.review, change.rating, now.getTime())
      const next = {...old, review: {level, due, day}}
      if (!validNote(next)) throw Error('review')
      if (old.review?.day !== day) credit = now
      latest[index] = next
    } else {
      if (old) latest.splice(index, 1)
      if (change.type === 'save') {
        const {original, correction, explanation} = item
        latest.unshift({original, correction, explanation, ...(old?.review && {review: old.review})})
      }
    }

    const text = JSON.stringify(latest)
    // Without Web Locks, at least detect a concurrent change before writing.
    if (store.getItem(notebookKey) !== raw) {
      this.refresh()
      return 'stale'
    }
    if (text !== raw) {
      store.setItem(notebookKey, text)
      if (store.getItem(notebookKey) !== text) throw Error('storage')
    }
    if (credit) this.io.credit(credit)
    this.show(latest)
    return 'saved'
  }

  private async commit(change: Change): Promise<Result> {
    try {
      const write = () => this.apply(change)
      return this.io.lock ? await this.io.lock(notebookKey, write) : write()
    } catch {
      this.show(this.notes, true)
      return 'error'
    }
  }

  save = async (item: Note) => {
    await this.commit({type: 'save', item, known: this.notes.some(n => sameNote(n, item))})
  }
  forget = (item: Note) => this.commit({type: 'forget', item})
  rate = (item: Note, rating: Rating) => this.commit({type: 'rate', item, rating})
}

export function useNotes() {
  const {set} = useStudy()
  const [view, display] = useState<View>({notes: [], unavailable: false})
  const [book] = useState(() => new NotebookStore({
    storage: () => window.localStorage,
    credit: now => set(s => record(s, now)),
    lock: async (name, write) => navigator.locks ? navigator.locks.request(name, write) : write(),
  }, display))
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === null || event.key === notebookKey) book.refresh()
    }
    window.addEventListener('storage', sync)
    window.addEventListener('focus', book.refresh)
    window.addEventListener('pageshow', book.refresh)
    book.refresh()
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('focus', book.refresh)
      window.removeEventListener('pageshow', book.refresh)
    }
  }, [book])
  return {...view, save: book.save, forget: book.forget, rate: book.rate}
}
