import { normalize, type State } from './learning'
import { ownLimits, type OwnCard } from './ownTypes'

type Row = { label: string; here: number; file: number; added: number }
const row = (label: string): Row => ({ label, here: 0, file: 0, added: 0 })
const written = (value?: string) => !!value?.trim()
const pair = (card: OwnCard) => JSON.stringify([normalize(card.term), normalize(card.meaning)])

// Keep related fields together. A local note, even without the corresponding
// code, belongs to that attempt and must never be attached to a different one.
function missing<T>(
  counts: Row,
  here: Record<string, T> = {},
  file: Record<string, T> = {},
  hasWork: (item: T) => boolean,
) {
  counts.here += Object.values(here).filter(hasWork).length
  const entries = Object.entries(file).filter(([, item]) => hasWork(item))
  const fresh = entries.filter(([id]) => !Object.hasOwn(here, id) || !hasWork(here[id]))
  counts.file += entries.length
  counts.added += fresh.length
  return fresh.map(([id, item]) => [id, item, here[id]] as const)
}

function versions(s: State) {
  const ids = Object.keys({ ...s.drafts, ...s.writingOriginals })
  return Object.fromEntries(ids.map(id => [id, { draft: s.drafts[id], first: s.writingOriginals?.[id] }]))
}

// Both profiles have passed decode(). Only pick the authored fields from the
// incoming profile, leaving this device's scores, day credits and plan intact.
export function supplement(current: State, incoming: State): { state: State; rows: Row[]; full: boolean } {
  const cards = row('Eigene Karten')
  const writing = row('Lektionstexte')
  const sentences = row('Kurssätze')
  const labs = row('Laborentwürfe')
  const notes = row('Weitere Notizen')
  const rows = [cards, writing, sentences, labs, notes]
  const state = { ...current }

  const own = current.own ?? []
  const ids = new Set(own.map(c => c.id))
  const pairs = new Set(own.map(pair))
  const fresh = (incoming.own ?? []).filter(c => !ids.has(c.id) && !pairs.has(pair(c)))
  cards.here = own.length
  cards.file = incoming.own?.length ?? 0
  cards.added = Math.min(fresh.length, ownLimits.cards - own.length)
  const full = fresh.length > cards.added
  if (cards.added) {
    const added = fresh.slice(0, cards.added).map(c => c.review ? { ...c, review: { ...c.review } } : { ...c })
    state.own = [...own, ...added]
  }

  for (const [id, { draft, first }] of missing(writing, versions(current), versions(incoming),
    item => written(item.draft) || written(item.first))) {
    if (written(draft)) state.drafts = { ...state.drafts, [id]: draft }
    if (first && written(first)) state.writingOriginals = { ...state.writingOriginals, [id]: first }
  }
  for (const [id, sentence] of missing(sentences, current.courseSentences, incoming.courseSentences, written)) {
    state.courseSentences = { ...state.courseSentences, [id]: sentence }
  }

  for (const [id, draft, local] of missing(labs, current.incidents, incoming.incidents,
    item => written(item.observation) || written(item.hypothesis) || written(item.note))) {
    const {observation,hypothesis,note}=draft
    const here=local??{selected:[],initial:-1,revised:-1,stage:0 as const}
    state.incidents = {...state.incidents,[id]:{...here,observation,hypothesis,note}}
  }
  for (const [id, { source, gap, note }, local] of missing(labs, current.javascript, incoming.javascript,
    item => written(item.source) || written(item.gap) || written(item.note))) {
    state.javascript = { ...state.javascript, [id]: { ...local, source, gap, note } }
  }
  for (const [id, { query }, local] of missing(labs, current.sql, incoming.sql, item => written(item.query))) {
    state.sql = { ...state.sql, [id]: { ...local, query } }
  }
  for (const [id, { source, comment }, local] of missing(labs, current.yaml, incoming.yaml,
    item => written(item.source) || written(item.comment))) {
    state.yaml = { ...state.yaml, [id]: { ...local, source, ...(comment === undefined ? {} : { comment }) } }
  }
  for (const [id, { commands, note, gap }, local] of missing(labs, current.git, incoming.git,
    item => !!item.commands.length || written(item.note) || written(item.gap))) {
    const draft = { ...local, commands: [...commands], note, ...(gap === undefined ? {} : { gap }) }
    state.git = { ...state.git, [id]: draft }
  }

  for (const [id, { draft }, local = { responses: [], pinned: [] }] of missing(
    notes, current.reader, incoming.reader, item => written(item.draft))) {
    state.reader = { ...state.reader, [id]: { ...local, draft } }
  }
  for (const [id, entry, local] of missing(notes, current.talks, incoming.talks, item => item.notes.some(written))) {
    state.talks = { ...state.talks, [id]: { ...local, notes: [...entry.notes] } }
  }
  for (const [id, { notes: text, reply }, local = { choices: [-1, -1, -1], checked: false, withText: false }] of missing(
    notes, current.radio, incoming.radio, item => written(item.notes) || written(item.reply))) {
    state.radio = { ...state.radio, [id]: { ...local, notes: text, reply } }
  }

  return { state: rows.some(r => r.added) ? state : current, rows, full }
}
