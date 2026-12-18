import { alltag } from './alltag.ts'
import { code } from './code.ts'
import { azure } from './azure.ts'
import type { Lesson, Skill, Track } from '../types'

export const tracks = {
  alltag: { title: 'Alltag', full: 'Deutsch im Alltag', description: 'Gespräche, Briefe und Diskussionen im Alltag.' },
  code: { title: 'Programmieren', full: 'Programmieren', description: 'Besprich Code und Fehler in JavaScript, TypeScript, C#, SQL und Python.' },
  azure: { title: 'Azure AZ-400', full: 'Azure AZ-400', description: 'Erkläre DevOps-Entscheidungen im Team. Mit Aufgaben zu Git, Pipelines und Monitoring.' },
}
export const trackKeys = Object.keys(tracks) as Track[]
export const lessons: Lesson[] = [...alltag, ...code, ...azure]
export const byTrack = (track: Track) => lessons.filter(l => l.track === track)
export const findLesson = (id: string) => lessons.find(l => l.id === id)
export const steps = (lesson: Lesson): Skill[] => [
  'reading', 'listening', 'grammar', ...(lesson.lab ? ['lab' as const] : []), 'writing', 'speaking', 'words',
]
export const skills: Record<Skill, string> = {
  reading: 'Lesen', listening: 'Hören', grammar: 'Grammatik', lab: 'Code & DevOps',
  writing: 'Schreiben', speaking: 'Sprechen', words: 'Wortschatz',
}
export const deck = lessons.flatMap(l => l.words.map((word, i) => ({
  ...word, id: l.id + '-' + i, index: i, lesson: l,
})))
export type Card = typeof deck[number]
export const studyGuide = 'https://learn.microsoft.com/de-de/credentials/certifications/resources/study-guides/az-400'
