export type Track = 'alltag' | 'code' | 'azure'
export type Skill = 'reading' | 'listening' | 'grammar' | 'lab' | 'writing' | 'speaking' | 'words'
export interface Word { de: string; en: string; example: string }
export interface Quiz { question: string; choices: string[]; correct: number; why: string }
export interface Prompt { task: string; check: string[]; model: string }
export interface Lesson {
  id: string
  track: Track
  title: string
  intro: string
  reading: string
  read: Quiz
  listening: string
  listen: Quiz
  grammar: { sentence: string; answers: string[]; hint: string; why: string }
  words: Word[]
  writing: Prompt
  speaking: Prompt
  lab?: Quiz & { code: string }
  source?: string
}
