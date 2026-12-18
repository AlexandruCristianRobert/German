import { checkItems, results } from './check'
import { byTrack, deck, lessons, steps, trackKeys } from './content'
import type { State } from './learning'
import { grammarIndex } from './grammarIndex'
import { isOwnCardId, planKey } from './planState'
import type { Lesson, Skill, Track } from './types'

export type PlanReason = 'due' | 'missed' | 'check' | 'continue' | 'new' | 'refresh'
export type PlanItem = { kind: 'drill' | 'recall' | 'own' | 'syntax' | 'shadow' | 'grammatik'; id: string; reason: PlanReason }

type Review = Exclude<PlanItem['kind'], 'drill' | 'own'>
interface Candidate {
  item: PlanItem
  lesson?: Lesson
  track: Track
  activity: Skill | Review
  due: number
}

function lowest(list: Candidate[], rank: (c: Candidate) => number) {
  const best = Math.min(...list.map(rank))
  return list.filter(c => rank(c) === best)
}

const productive = (c: Candidate) => c.activity === 'speaking' || c.activity === 'writing'
const technical = (c: Candidate) => c.lesson ? !!c.lesson.lab : c.track !== 'alltag'
const variety: Candidate['activity'][] = ['reading', 'lab', 'speaking', 'listening', 'writing', 'grammar']
const groups = trackKeys.map(byTrack)

/** Suggest a plan from a snapshot. All times and rotation come from the supplied local date. */
export function suggest(state: State, now: Date, count: number, exclude: string[] = []): PlanItem[] {
  const size = Math.min(12, Math.max(0, Math.trunc(count)))
  if (!size) return []
  const midnight = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const day = new Date(midnight).toISOString().slice(0, 10)
  const blocked = new Set(exclude)
  const focus = (lesson: Lesson) => state.focus === 'mix' || state.focus === lesson.track
  const areas = state.check ? results(state.check.answers).areas : []
  const targets = new Map(checkItems.filter((q, i) => state.check && state.check.answers[i] !== q.answer)
    .map(q => [q.target.join('/'), areas.find(a => a.area === q.area)!.ok]))
  const pool: Candidate[] = []
  function add(item: PlanItem, lesson: Lesson, activity: Candidate['activity'], due = 0) {
    if (!blocked.has(item.kind + ':' + item.id)) pool.push({ item, lesson, track:lesson.track, activity, due })
  }
  function review(kind: Review, id: string, lesson: Lesson, due?: number, credited?: string) {
    if (due !== undefined && due <= now.getTime() && credited !== day) {
      add({ kind, id, reason: 'due' }, lesson, kind, due)
    }
  }

  const topics = lessons.filter(focus)
  // The final vocabulary round both finishes a lesson and schedules six
  // cards. Reserve one such round and avoid repeating its cards in recall.
  const ready = topics.filter(l => !state.done[l.id + '/words'] && !blocked.has('drill:' + l.id + '/words') &&
    steps(l).every(s => s === 'words' || state.done[l.id + '/' + s]))
  const closing = ready.find(l => l.id === state.last) ?? ready[0]
  const picked: Candidate[] = []
  if (closing) {
    const item: PlanItem = { kind: 'drill', id: closing.id + '/words', reason: 'continue' }
    picked.push({ item, lesson: closing, track:closing.track, activity: 'words', due: 0 })
  }
  for (const card of deck) {
    if (card.lesson !== closing && focus(card.lesson)) {
      review('recall', card.id, card.lesson, state.reviews[card.id]?.due, state.recall?.[card.id]?.day)
    }
  }
  // Both card sources share a single vocabulary budget. Personal text stays
  // in the deck, so edits are reflected without copying it into the plan.
  for (const card of state.own ?? []) {
    if (!card.review || card.review.due > now.getTime() || card.day === day || !isOwnCardId(card.id) ||
      (state.focus !== 'mix' && state.focus !== card.track) || blocked.has('own:' + card.id)) continue
    pool.push({ item: { kind: 'own', id: card.id, reason: 'due' }, activity: 'recall', track: card.track, due: card.review.due })
  }
  for (const task of grammarIndex) {
    const memory = state.grammatik?.[task.id]
    if (!memory || memory.due > now.getTime() || memory.day === day ||
      (state.focus !== 'mix' && state.focus !== task.track) || blocked.has('grammatik:' + task.id)) continue
    pool.push({item:{kind:'grammatik',id:task.id,reason:'due'}, activity:'grammatik',track:task.track,due:memory.due})
  }
  for (const lesson of topics) {
    for (const kind of ['syntax', 'shadow'] as const) {
      const memory = state[kind]?.[lesson.id]
      review(kind, lesson.id, lesson, memory?.due, memory?.day)
    }
    const skills = steps(lesson)
    const started = lesson.id === state.last || state.drafts[lesson.id]?.trim() ||
      skills.some(skill => state.done[lesson.id + '/' + skill])
    for (const skill of skills) {
      if (skill === 'words') continue
      const id = lesson.id + '/' + skill
      const reason = state.missed[id] ? 'missed' : state.done[id] ? 'refresh' :
        targets.has(id) ? 'check' : started ? 'continue' : 'new'
      add({ kind: 'drill', id, reason }, lesson, skill)
    }
  }

  const activityCount = (c: Candidate) => picked.filter(p => p.activity === c.activity).length
  const trackCount = (c: Candidate) => picked.filter(p => p.track === c.track).length
  // Start with the oldest card, then alternate decks when possible. A previous
  // round's last completed deck also protects short, one-card rounds from starvation.
  const prior = state.plan
  let lastDeck = prior?.items.findLast(item =>
    (item.kind === 'recall' || item.kind === 'own') && prior.marks[planKey(item)])?.kind
  function oldest(options: Candidate[]) {
    if (lastDeck && options.some(c => c.activity === 'recall' && c.item.kind !== lastDeck)) {
      options = options.filter(c => c.item.kind !== lastDeck)
    }
    return lowest(options, c => c.due)
  }
  function take(choice: Candidate) {
    picked.push(choice)
    if (choice.activity === 'recall') lastDeck = choice.item.kind
    pool.splice(pool.indexOf(choice), 1)
  }

  // Share the review budget between spaced practice, previous mistakes and
  // diagnostic targets. No single review type can occupy most of the plan.
  const unstudied = (c: Candidate) => c.item.reason === 'new' || c.item.reason === 'continue'
  const fresh = pool.filter(unstudied)
  const separateSlots = !closing && fresh.length && !fresh.some(c => productive(c) && (state.focus !== 'mix' || technical(c)))
  const budget = Math.max(1, Math.min(Math.floor(size * 2 / 3), size - (separateSlots ? 2 : 1)))
  const limit = Math.ceil(size / 3)
  while (picked.length < budget) {
    const before = picked.length
    for (const reason of ['due', 'missed', 'check'] as const) {
      if (picked.length === budget) break
      let options = pool.filter(c => c.item.reason === reason && activityCount(c) < limit)
      if (!options.length) continue
      options = lowest(options, activityCount)
      if (reason === 'due') options = oldest(options)
      if (reason === 'check') options = lowest(options, c => targets.get(c.item.id)!)
      take(lowest(options, trackCount)[0])
    }
    if (picked.length === before) break
  }

  // Return to a draft or an unfinished lesson before opening a new topic.
  // Once all drills are complete, change the starting topic each local day.
  const ordinal = Math.floor(midnight / 86_400_000)
  const rotation = groups.flatMap(group => {
    const offset = ordinal % group.length
    return [...group.slice(offset), ...group.slice(0, offset)]
  })
  const topicRank = (c: Candidate) => {
    if (!c.lesson) return 0
    if (c.item.reason === 'refresh') return rotation.indexOf(c.lesson)
    if (c.lesson.id === state.last) return -2
    if (state.drafts[c.lesson.id]?.trim()) return -1
    return topics.indexOf(c.lesson)
  }

  while (picked.length < size && pool.length) {
    const drills = pool.filter(c => c.item.kind === 'drill')
    if (!drills.length) {
      take(oldest(pool)[0])
      continue
    }
    // Reserve room for active production and a technical context even
    // when the learner has already finished that part of the course.
    let options = drills
    const remaining = size - picked.length
    const needsOutput = size > 1 && !picked.some(productive)
    const needsTech = state.focus === 'mix' && !picked.some(technical)
    if (remaining === 1 && needsOutput) options = lowest(options, c => Number(!productive(c)))
    const reserveLab = remaining === 2 && needsOutput && options.some(c => unstudied(c) && technical(c))
    if (needsTech && (remaining === 1 || reserveLab) &&
      !(size === 1 && options.some(c => c.item.reason === 'continue'))) {
      options = lowest(options, c => Number(!technical(c)))
    }

    options = lowest(options, c => unstudied(c) ? 0 : c.item.reason === 'refresh' ? 2 : 1)
    options = lowest(options, trackCount)
    options = lowest(options, c => Number(c.item.reason === 'new'))
    const resuming = !picked.length && options.some(c => c.item.reason === 'continue')
    if (resuming) {
      options = lowest(options, topicRank)
      options = lowest(options, c => Number(c.activity !== 'writing' || !c.lesson || !state.drafts[c.lesson.id]?.trim()))
    } else {
      options = lowest(options, activityCount)
      options = lowest(options, topicRank)
      if (needsTech && options.every(technical)) options = lowest(options, c => Number(c.activity !== 'lab'))
      options = lowest(options, c => variety.indexOf(c.activity))
    }
    take(options[0])
  }
  // Several overdue items may all belong to one track. Keep the first
  // priority and the order within each track, alternating where possible.
  if (state.focus !== 'mix') return picked.map(c => c.item)
  const ordered: Candidate[] = []
  while (picked.length) {
    const balanced = lowest(picked, c => ordered.filter(p => p.track === c.track).length)
    const next = balanced.find(c => c.track !== ordered.at(-1)?.track) ?? balanced[0]
    ordered.push(next)
    picked.splice(picked.indexOf(next), 1)
  }
  return ordered.map(c => c.item)
}
