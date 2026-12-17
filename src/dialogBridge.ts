import type { Dialog, Response, Role } from './dialogLogic'

// Ephemeral handoff, consumed once and never placed in the URL or browser storage.
let draft:{lesson:string;message:string}|undefined
export function prepareDialog(d:Dialog,role:Role,answers:Response[]){
  const attempts=answers.filter(a=>a.text.trim()).map(a=>
    'Ziel: '+d.lines[a.index].goal+'\nMein Versuch: '+a.text.trim())
  draft={lesson:d.lesson,message:[
    'Ich möchte auf B2-Niveau ein Gespräch üben. '+d.scene,
    'Meine Rolle: '+d.roles[role]+'. Deine Rolle: '+d.roles[1-role]+'.',
    ...attempts,
    attempts.length?'Gib mir zuerst einen kurzen sprachlichen Tipp zu meinen Formulierungen.':'',
    'Führe die Szene mit einer neuen Schwierigkeit fort. Stell mir eine Frage und warte auf meine Antwort.',
  ].filter(Boolean).join('\n\n')}
}
export function takeDialog(lesson:string){
  const value=draft
  draft=undefined
  return value?.lesson===lesson?value.message:''
}
