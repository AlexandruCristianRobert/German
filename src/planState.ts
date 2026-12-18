import { deck, findLesson, lessons, steps, trackKeys } from './content'
import { grammarInfo } from './grammarIndex'
import type { PlanItem, PlanReason } from './dailyPlan'
import type { State } from './learning'

export type Plan = {
  day: string
  focus: State['focus']
  items: PlanItem[]
  marks: Record<string, 'ok' | 'practice'>
}

export function planKey(item: Pick<PlanItem, 'kind' | 'id'>): string {
  return item.kind + ':' + item.id
}

const reasons: PlanReason[] = ['due', 'missed', 'check', 'continue', 'new', 'refresh']

function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

// Validate the calendar label independently of the importing device's time zone.
function validDay(day: unknown) {
  return typeof day === 'string' && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)
    && new Date(day).toJSON()?.slice(0, 10) === day
}

function validItem(item: unknown): item is PlanItem {
  if (!isRecord(item) || typeof item.id !== 'string' || !reasons.some(r => r === item.reason)) return false
  switch (item.kind) {
    case 'drill':
      return lessons.some(l => steps(l).some(skill => item.id === l.id + '/' + skill))
    case 'recall':
      return deck.some(card => card.id === item.id)
    case 'grammatik':
      return !!grammarInfo(item.id)
    case 'syntax':
    case 'shadow':
      return !!findLesson(item.id)
    default:
      return false
  }
}

export function validPlan(value: unknown): value is Plan {
  if (!isRecord(value) || !validDay(value.day) ||
      !['mix', ...trackKeys].some(focus => focus === value.focus) ||
      !Array.isArray(value.items) || value.items.length < 1 || value.items.length > 12 ||
      !isRecord(value.marks)) return false

  // Changing focus can preserve completed tasks from an earlier track.
  const keys = new Set<string>()
  for (const item of value.items) {
    if (!validItem(item)) return false
    const key = planKey(item)
    if (keys.has(key)) return false
    keys.add(key)
  }
  return Object.entries(value.marks).every(([key, mark]) =>
    keys.has(key) && (mark === 'ok' || mark === 'practice'))
}

export function markPlan(s: State, kind: PlanItem['kind'], id: string, passed: boolean, day: string): State {
  const plan = s.plan
  if (!plan || plan.day !== day || !plan.items.some(item => item.kind === kind && item.id === id)) return s

  const key = planKey({kind, id})
  const status = passed ? 'ok' : 'practice'
  if (plan.marks[key] === 'ok' || plan.marks[key] === status) return s
  return {...s, plan: {...plan, marks: {...plan.marks, [key]: status}}}
}
