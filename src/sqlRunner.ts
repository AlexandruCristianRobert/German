import type { Job } from './sqlWorker'
import type { SqlRun } from './sqlEngine'
import { runLab } from './labRunner'

export function execute(job:Job,signal:AbortSignal){
  return runLab<SqlRun>(()=>new Worker(new URL('./sqlWorker.ts',import.meta.url),{type:'module'}),job,signal,
    'SQLite konnte nicht geladen werden. Öffne das Labor einmal mit Internetverbindung und versuche es erneut.',
    'Die Abfrage dauert zu lange. Prüfe, wie du die Tabellen verknüpfst.')
}
