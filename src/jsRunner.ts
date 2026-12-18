import { runLab } from './labRunner'
import type { JsJob, JsRun } from './jsTypes'

export function executeJs(job:JsJob,signal:AbortSignal){
  return runLab<JsRun[]>(()=>new Worker(new URL('./jsWorker.ts',import.meta.url),{type:'module'}),job,signal,
    'JavaScript konnte nicht ausgeführt werden. Lade das Labor erneut und prüfe deinen Code.',
    'Das Zeitlimit ist erreicht. Prüfe Schleifen und Abbruchbedingungen.')
}
