import { incidents } from './content/incidents'
import type { IncidentDraft } from './incidentTypes'

export function tutorIncident(mode?:string, lesson?:string, contextId?:string) {
  if ((mode !== 'code' && mode !== 'azure') || !lesson?.startsWith(mode + '-')) return
  return incidents.find(task => task.lesson === lesson && 'einsatz-' + task.id === contextId)
}

const originalMarker = '\n\nMeine Einschätzung vor der neuen Meldung\n'
const noteMarker = '\n\nMeine Übergabe ans Team\n'

// Keep the evidence table, decisions, explanations and model answer out of
// the composer. Only the learner's visible fields belong in the handoff.
export function incidentPrompt(task:{intro:string;update:string}, draft:IncidentDraft) {
  if (draft.stage !== 3 && draft.stage !== 4) return
  const note = draft.stage === 4 ? draft.note.trim() : ''
  const instruction = [
    'Gib mir als Teammitglied kurz Rückmeldung zu meinem Deutsch auf B2-Niveau.',
    'Trenne ich Beobachtung und Vermutung klar genug?',
    note ? 'Prüfe auch, ob meine Übergabe die neue Meldung verständlich einordnet.' :
      'Stell mir eine Rückfrage zur neuen Meldung, ohne die Lösung vorwegzunehmen.',
    'Schlage eine konkrete sprachliche Verbesserung vor.',
  ].join(' ')
  const context = [instruction, 'Ausgangslage\n' + task.intro, 'Neue Meldung\n' + task.update].join('\n\n')
  const assessment = [draft.observation.trim(), draft.hypothesis.trim()].filter(Boolean).join('\n')
  return context + originalMarker + assessment + (note ? noteMarker + note : '')
}

const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('de',{granularity:'sentence'}) : undefined
const words = (value:string) => value.normalize('NFC').toLocaleLowerCase('de').match(/[\p{L}\p{N}]+/gu) ?? []

// The tutor normally rewrites only the last sentence. Compare that first,
// then allow a closer match to a different sentence, a field or the full
// contribution. Use the edited message, never the exercise or stored draft.
export function incidentOriginal(text:string, correction:string) {
  const start = text.indexOf(originalMarker)
  if (start < 0) return text
  const body = text.slice(start + originalMarker.length).replace(noteMarker, '\n\n').trim()
  if (!body) return text
  const lines = body.split(/\n+/u).map(line=>line.trim()).filter(Boolean)
  const sentences = lines.flatMap(line=>segmenter ?
    Array.from(segmenter.segment(line), part=>part.segment.trim()) : line.split(/(?<=[.!?])\s+/u)).reverse()
  const options = new Set([...sentences, ...lines, ...body.split(/\n{2,}/u), body])
  const corrected = words(correction)
  const counts = new Map<string,number>()
  for (const word of corrected) counts.set(word,(counts.get(word) ?? 0)+1)
  let best = sentences[0] || body
  let score = 0
  for (const option of options) {
    const tokens = words(option)
    const seen = new Map<string,number>()
    let matches = 0
    for (const token of tokens) {
      const count = seen.get(token) ?? 0
      if (count < (counts.get(token) ?? 0)) {
        seen.set(token,count+1)
        matches++
      }
    }
    const similarity = 2*matches/(tokens.length+corrected.length)
    if (similarity > score) { best=option; score=similarity }
  }
  return best
}
