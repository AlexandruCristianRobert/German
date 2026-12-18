import { lessons, trackKeys } from './content'
import { localDay, nextReview, normalize, record, type Rating, type State } from './learning'
import { ownLimits, type OwnCard, type OwnDraft } from './ownTypes'
import { radioIds } from './radioTypes'
import { articleIds } from './readerTypes'

const origins = new Set([
  ...radioIds.map(id => 'radio/' + id),
  ...articleIds.map(id => 'lesen/' + id),
  ...lessons.flatMap(l => ['lesson/' + l.id, 'hoeren/' + l.id]),
])
const fields = ['term', 'meaning', 'example', 'gap'] as const
const labels = { term: 'Ausdruck', meaning: 'Bedeutung', example: 'Beispiel', gap: 'Lückentext' }
const cardKeys = new Set([...fields, 'track', 'origin', 'id', 'review', 'day'])
const invalidCharacters = /[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]/u
const visible = (text: string) => /[^\s\p{Cf}]/u.test(text)
const clean = (text: string) => text.normalize('NFC').replace(/[\r\n\t\u2028\u2029]+/gu, ' ').trim()

export function cleanDraft(d: OwnDraft): OwnDraft {
  // Pick fields explicitly. Editors may have started with a rated card.
  return {
    term: clean(d.term), meaning: clean(d.meaning), example: clean(d.example), gap: clean(d.gap),
    track: d.track, ...(d.origin === undefined ? {} : { origin: clean(d.origin) }),
  }
}

function plain(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function draftShape(value: unknown): value is OwnDraft & Record<string, unknown> {
  return plain(value) && fields.every(key => typeof value[key] === 'string') &&
    typeof value.track === 'string' && (value.origin === undefined || typeof value.origin === 'string')
}

export function gapParts(d: OwnDraft): string[] {
  if (typeof d.example !== 'string' || typeof d.gap !== 'string' || !visible(d.gap) ||
    d.gap.length > ownLimits.gap || d.example.length > ownLimits.example ||
    invalidCharacters.test(d.gap) || invalidCharacters.test(d.example)) return []
  // Prefer whole words so that „Monat“ does not create an extra gap in
  // „Monate“. If a learner deliberately picks only a suffix, keep it literal.
  const word = /[\p{L}\p{M}\p{N}_]/u
  const parts: string[] = []
  let from = 0
  for (let i = d.example.indexOf(d.gap); i >= 0; i = d.example.indexOf(d.gap, i + 1)) {
    const end = i + d.gap.length
    if (i < from || (i && word.test(d.example[i - 1]) && word.test(d.gap[0])) ||
      (end < d.example.length && word.test(d.example[end]) && word.test(d.gap.at(-1)!))) continue
    parts.push(d.example.slice(from, i))
    from = end
  }
  if (parts.length) return [...parts, d.example.slice(from)]
  const literal = d.example.split(d.gap)
  return literal.length > 1 ? literal : []
}

function fieldProblem(d: OwnDraft) {
  for (const key of fields) {
    if (d[key].length > ownLimits[key]) return 'Für das Feld „' + labels[key] + '“ sind höchstens ' + ownLimits[key] + ' Zeichen erlaubt.'
    if (invalidCharacters.test(d[key])) return 'Entferne bitte die Steuerzeichen aus dem Feld „' + labels[key] + '“.'
  }
  if (!visible(d.term)) return 'Gib den deutschen Ausdruck ein.'
  if (!visible(d.meaning)) return 'Ergänze die Bedeutung des Ausdrucks.'
  if (!trackKeys.includes(d.track)) return 'Wähle einen gültigen Lernpfad.'
  if (d.origin !== undefined && !origins.has(d.origin)) return 'Diese Quelle gehört zu keiner bekannten Übung.'
  if (d.gap && !gapParts(d).length) return 'Übernimm den fehlenden Ausdruck genau aus dem Beispiel. Achte auf Groß- und Kleinschreibung.'
  return ''
}

// The learning module imports validOwn for backup validation. Only read its
// bindings when a function is called, never during module initialization.
function pair(d: OwnDraft) {
  return JSON.stringify([normalize(d.term), normalize(d.meaning)])
}

export function draftProblem(d: OwnDraft, cards: OwnCard[], exceptId?: string): string {
  if (!draftShape(d)) return 'Prüfe die Felder deiner Karte.'
  const draft = cleanDraft(d)
  const problem = fieldProblem(draft)
  if (problem) return problem
  if (cards.length >= ownLimits.cards && !cards.some(c => c.id === exceptId)) {
    return 'Du hast bereits ' + ownLimits.cards + ' eigene Karten. Entferne eine Karte, um Platz zu schaffen.'
  }
  const key = pair(draft)
  if (cards.some(c => c.id !== exceptId && pair(c) === key)) return 'Du hast diesen Ausdruck mit derselben Bedeutung bereits gespeichert.'
  return ''
}

function validId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-f0-9]{24}$/.test(id)
}

function validDay(day: unknown) {
  return typeof day === 'string' && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(day) &&
    new Date(day).toJSON()?.slice(0, 10) === day
}

function validReview(value: unknown) {
  return plain(value) && Object.keys(value).length === 2 &&
    typeof value.level === 'number' && Number.isInteger(value.level) && value.level >= 0 && value.level <= 7 &&
    typeof value.due === 'number' && Number.isSafeInteger(value.due) && value.due >= 0 && value.due < 8_640_000_000_000_000
}

export function validOwn(value: unknown): boolean {
  if (!Array.isArray(value) || value.length > ownLimits.cards || Object.keys(value).length !== value.length) return false
  const ids = new Set<string>()
  const pairs = new Set<string>()
  for (const item of value) {
    if (!draftShape(item) || Object.keys(item).some(k => !cardKeys.has(k)) ||
      !validId(item.id) || ids.has(item.id) || fieldProblem(item) || fields.some(k => item[k] !== clean(item[k]))) return false
    // Editing an expression resets its schedule, but not the last credit date.
    if (item.day !== undefined && !validDay(item.day)) return false
    if (item.review !== undefined && (item.day === undefined || !validReview(item.review))) return false
    const key = pair(item)
    if (pairs.has(key)) return false
    pairs.add(key)
    ids.add(item.id)
  }
  return true
}

export function sameOwn(a: OwnCard | undefined, b: OwnCard): boolean {
  return !!a && a.id === b.id && fields.every(k => a[k] === b[k]) && a.track === b.track &&
    a.origin === b.origin && a.day === b.day && a.review?.level === b.review?.level && a.review?.due === b.review?.due
}

export function saveOwn(s: State, draft: OwnDraft, id: string, previous?: OwnCard): State {
  const cards = s.own ?? []
  if (!validId(id)) return s
  const current = cards.find(c => c.id === id)
  if (previous ? !sameOwn(current, previous) : !!current) return s
  if (draftProblem(draft, cards, previous?.id)) return s
  const saved: OwnCard = { ...cleanDraft(draft), id }
  if (!current) return { ...s, own: [saved, ...cards] }
  if (current.day !== undefined) saved.day = current.day
  if (current.review && current.term === saved.term && current.meaning === saved.meaning && current.gap === saved.gap) {
    saved.review = current.review
  }
  if (sameOwn(current, saved)) return s
  return { ...s, own: cards.map(c => c === current ? saved : c) }
}

export function removeOwn(s: State, previous: OwnCard): State {
  const cards = s.own ?? []
  if (!cards.some(c => sameOwn(c, previous))) return s
  return { ...s, own: cards.filter(c => c.id !== previous.id) }
}

export function rateOwn(s: State, previous: OwnCard, rating: Rating, now = new Date()): State {
  const cards = s.own ?? []
  const current = cards.find(c => sameOwn(c, previous))
  if (!current || !['again', 'good', 'easy'].includes(rating)) return s
  const day = localDay(now)
  if (!validDay(day)) return s
  const review = nextReview(current.review, rating, now.getTime())
  if (!validReview(review) || (current.day === day && review === current.review)) return s
  const credited = current.day === day ? s : record(s, now)
  return { ...credited, own: cards.map(c => c === current ? { ...current, day, review } : c) }
}

export function queueOwn(cards: OwnCard[], now: number): OwnCard[] {
  const due = cards.filter(c => c.review && c.review.due <= now)
  due.sort((a, b) => a.review!.due - b.review!.due)
  return [...due, ...cards.filter(c => !c.review)]
}
