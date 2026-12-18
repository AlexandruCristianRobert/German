export const incidentIds = ['buchung', 'quote', 'wiederholung'] as const
export type IncidentId = typeof incidentIds[number]
export const incidentLimits = {observation: 500, hypothesis: 500, note: 1500} as const

export type IncidentDraft = {
  selected: number[]
  initial: number
  observation: string
  hypothesis: string
  revised: number
  note: string
  stage: 0 | 1 | 2 | 3 | 4
  day?: string
}

const fields = ['observation', 'hypothesis', 'note'] as const
const keys = new Set(['selected', 'initial', 'revised', 'stage', 'day', ...fields])
const index = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max

// Only the common file format belongs in the initial bundle. The exercise
// checks the selected rows and decisions against its current content on open.
export function validIncident(value: unknown, validDay: (v: unknown) => boolean): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const d = value as IncidentDraft
  if (Object.keys(d).some(k => !keys.has(k)) || !index(d.stage, 0, 4) ||
      !index(d.initial, -1, 2) || !index(d.revised, -1, 2) ||
      !fields.every(k => typeof d[k] === 'string' && d[k].length <= incidentLimits[k]) ||
      (d.day !== undefined && !validDay(d.day))) return false
  return Array.isArray(d.selected) && d.selected.length <= 8 && new Set(d.selected).size === d.selected.length &&
    Array.from(d.selected).every(i => index(i, 0, 7))
}
