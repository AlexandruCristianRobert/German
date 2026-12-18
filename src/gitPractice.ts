import { gitLimits, type GitDraft, type GitId, type GitScenario } from './gitTypes'
import { runGit } from './gitEngine'
import { accepted, localDay, normalize, record, type State } from './learning'

export const emptyGit:GitDraft={commands:[],note:''}
export const draftFor=(s:State,id:GitId)=>s.git?.[id]??emptyGit

// Store a bounded list of simulated changes. The interpreter is the only
// consumer of restored commands. Never hydrate repo objects from a backup.
export function replayGit(task:GitScenario,commands:string[]){
  let repo=task.initial
  if(commands.length>gitLimits.steps)return {valid:false,repo}
  for(const command of commands){
    const result=runGit(repo,command)
    if(!result.ok||result.repo===repo)return {valid:false,repo:task.initial}
    repo=result.repo
  }
  return {valid:true,repo}
}

export function updateGit(s:State,id:GitId,previous:GitDraft,patch:Partial<Pick<GitDraft,'commands'|'note'|'gap'>>):State{
  if(draftFor(s,id)!==previous)return s
  const draft={...previous,...patch}
  if(patch.commands){
    if(patch.commands.length>gitLimits.steps||patch.commands.some(c=>c.length>gitLimits.command||!/^git[ \t]+\S/.test(c)||/[\r\n\0]/.test(c)))return s
    delete draft.gap
  }
  if(draft.note.length>gitLimits.note||(draft.gap?.length??0)>100)return s
  return {...s,git:{...s.git,[id]:draft}}
}

export function wordCount(value:string){
  return value.match(/[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*/gu)?.length??0
}

export function noteReady(task:GitScenario,text:string){
  return wordCount(text)>=8&&normalize(text)!==normalize(task.language.starter)
}

export function creditGit(s:State,task:GitScenario,previous:GitDraft,reviewed:boolean,now=new Date()):State{
  const {id,language}=task
  const day=localDay(now)
  if(!reviewed||previous!==draftFor(s,id)||previous.day===day||
    !accepted(previous.gap??'',language.answers)||!noteReady(task,previous.note))return s
  const {valid,repo}=replayGit(task,previous.commands)
  if(!valid||!task.check(repo).every(goal=>goal.pass))return s
  return {...record(s,now),git:{...s.git,[id]:{...previous,day}}}
}

export function gitPrompt(task:GitScenario,note:string){
  return [
    'Übe mit mir ein Gespräch im Entwicklungsteam auf Deutsch. Es geht um Git in einer Simulation.',
    task.mission,task.language.task,
    note.trim()?'Meine Nachricht ans Team\n'+note.trim():'',
    note.trim()?'Verbessere meine Formulierung, wenn nötig, und stelle mir eine fachliche Rückfrage.':
      'Stelle mir eine kurze Rückfrage, ohne die Lösung vorwegzunehmen. Korrigiere auch mein Deutsch.',
  ].filter(Boolean).join('\n\n')
}
