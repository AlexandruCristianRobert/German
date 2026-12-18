import type { Incident } from './content/incidents'
import { incidentIds, incidentLimits, validIncident, type IncidentDraft } from './incidentTypes'
import { localDay, record, type State } from './learning'

export type IncidentAction =
  | {type: 'select'; index: number}
  | {type: 'choose'; index: number}
  | {type: 'write'; field: keyof typeof incidentLimits; text: string}
  | {type: 'advance'}
  | {type: 'finish'; marks: boolean[]}
  | {type: 'restart'}

export function wordCount(text: string): number {
  return text.normalize('NFC').match(/\p{L}[\p{L}\p{M}]*(?:[-‑’']\p{L}[\p{L}\p{M}]*)*/gu)?.length ?? 0
}

type Stage = IncidentDraft['stage']
function problem(task: Incident, d: IncidentDraft): {stage: Stage; message: string} | undefined {
  const missing = task.rows.some((row, i) => row.relevant && !d.selected.includes(i))
  const extra = d.selected.some(i => !task.rows[i]?.relevant) || new Set(d.selected).size !== d.selected.length
  if (missing && extra) return {stage: 0, message: 'Es fehlen Belege und mindestens eine markierte Zeile gehört nicht dazu. Prüfe die Auswahl anhand der Aufgabe.'}
  if (extra) return {stage: 0, message: 'Du hast alle Belege gefunden. Entferne noch die Zeilen, die nicht zur Aufgabe gehören.'}
  if (missing) return {stage: 0, message: d.selected.length ? 'Es fehlen noch Belege. Prüfe, welche weiteren Zeilen zum gesuchten Vorgang gehören.' : 'Markiere zuerst die Zeilen, die für die Aufgabe wichtig sind.'}
  if (d.stage >= 1 && d.initial !== task.initial.correct) {
    return {stage: 1, message: d.initial === -1 ? 'Wähle deine erste Einschätzung.' : 'Diese Einschätzung passt nicht zu allen markierten Belegen. Prüfe die anderen Möglichkeiten.'}
  }
  if (d.stage >= 2 && wordCount(d.observation) < 5) return {stage: 2, message: 'Beschreibe in mindestens 5 Wörtern, was du in den Daten beobachtest.'}
  if (d.stage >= 2 && wordCount(d.hypothesis) < 5) return {stage: 2, message: 'Formuliere deine Vermutung vorsichtig und verwende mindestens 5 Wörter.'}
  if (d.stage >= 3 && d.revised !== task.revised.correct) {
    return {stage: 3, message: d.revised === -1 ? 'Entscheide nach der neuen Meldung, wie es weitergehen soll.' : 'Diese Wahl berücksichtigt die neue Meldung nicht ausreichend. Prüfe, was sich dadurch ändert.'}
  }
  if (d.stage === 4 && wordCount(d.note) < 20) return {stage: 4, message: 'Schreibe mindestens 20 Wörter für die Übergabe. Nenne den Befund und den nächsten Schritt.'}
}

export function blocker(task: Incident, d: IncidentDraft): string {
  return problem(task, d)?.message ?? ''
}

const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && localDay(new Date(v + 'T12:00:00')) === v
function restart(saved?: IncidentDraft): IncidentDraft {
  const d: IncidentDraft = {stage: 0, selected: [], initial: -1, revised: -1, observation: '', hypothesis: '', note: ''}
  if (saved) {
    for (const field of ['observation', 'hypothesis', 'note'] as const) {
      if (typeof saved[field] === 'string') d[field] = saved[field].slice(0, incidentLimits[field])
    }
    // The date records past credit even while a new attempt is in progress.
    if (isDay(saved.day)) d.day = saved.day
  }
  return d
}

// Backups are checked without loading the exercise texts. On open, only go
// back as far as the first unmet prerequisite and keep the learner's writing.
function repair(task: Incident, saved?: IncidentDraft): IncidentDraft {
  if (!saved || !validIncident(saved, isDay)) return restart(saved)
  const stage = problem(task, saved)?.stage ?? saved.stage
  const selected = saved.selected.filter(i => i < task.rows.length)
  const initial = stage === 0 ? -1 : saved.initial
  const revised = stage < 3 ? -1 : saved.revised
  if (stage === saved.stage && selected.length === saved.selected.length && initial === saved.initial && revised === saved.revised) return saved
  return {...saved, stage, selected, initial, revised}
}

// Stable first-edit and repair tokens let the UI reject stale events even
// when two different attempts happen to contain exactly the same text.
const tokens = new WeakMap<Incident | IncidentDraft, {task: Incident; draft: IncidentDraft}>()
export function draftFor(s: State, task: Incident): IncidentDraft {
  const saved = s.incidents?.[task.id]
  const key = saved && typeof saved === 'object' ? saved : task
  const cached = tokens.get(key)
  if (cached?.task === task) return cached.draft
  const draft = repair(task, saved)
  if (draft !== saved) {
    Object.freeze(draft.selected)
    Object.freeze(draft)
  }
  tokens.set(key, {task, draft})
  return draft
}

export function updateIncident(s: State, task: Incident, expected: IncidentDraft, action: IncidentAction, now = new Date()): State {
  if (!incidentIds.includes(task.id) || draftFor(s, task) !== expected) return s
  const {stage, selected} = expected
  const save = (patch: Partial<IncidentDraft>, state = s): State => ({
    ...state, incidents: {...state.incidents, [task.id]: {...expected, ...patch}},
  })
  switch (action.type) {
    case 'select': {
      const {index} = action
      if (stage !== 0 || !Number.isInteger(index) || index < 0 || index >= task.rows.length) return s
      return save({selected: selected.includes(index) ? selected.filter(i => i !== index) : [...selected, index].sort((a, b) => a - b)})
    }
    case 'choose': {
      if (stage !== 1 && stage !== 3) return s
      const field = stage === 1 ? 'initial' : 'revised'
      const {index} = action
      if (!Number.isInteger(index) || index < 0 || index >= task[field].options.length || expected[field] === index) return s
      return save({[field]: index})
    }
    case 'write': {
      const {field, text} = action
      if (stage === 2 ? field !== 'observation' && field !== 'hypothesis' : stage !== 4 || field !== 'note') return s
      if (typeof text !== 'string' || text.length > incidentLimits[field] || text === expected[field]) return s
      return save({[field]: text})
    }
    case 'advance':
      if (stage === 4 || blocker(task, expected)) return s
      return save({stage: (stage + 1) as Stage})
    case 'finish': {
      const {marks} = action
      const day = localDay(now)
      if (stage !== 4 || !isDay(day) || expected.day === day || blocker(task, expected) ||
          !Array.isArray(marks) || marks.length !== 3 || ![0, 1, 2].every(i => marks[i] === true)) return s
      return save({day}, record(s, now))
    }
    case 'restart':
      return save(restart(expected))
    default:
      return s
  }
}
