import { incidentIds, validIncident, type IncidentId, type IncidentDraft } from './incidentTypes'
import { validPosition, isChapter, sentenceLimit, type CoursePosition } from './routeTypes'
import { talkIds, validTalkLog, type TalkLog } from './talkLog'
import { validOwn } from './ownLogic'
import type { OwnCard } from './ownTypes'
import type { Lesson, Skill, Track } from './types'
import { radioIds, radioLessons, noteLimit, replyLimit, type RadioLog } from './radioTypes'
import { jsIds, jsLessons, jsLimits, type JsId, type JsDraft } from './jsTypes'
import { gitIds, gitLessons, gitLimits, type GitDraft } from './gitTypes'
import { grammarIndex, grammarInfo } from './grammarIndex'
import { dialogLessons } from './dialogIndex'
import { articleIds, summaryLimit, type ReadingLog } from './readerTypes'
import { sqlLessons } from './sqlLinks'
import { yamlIds, yamlLimit, answerLimit, type YamlDraft } from './yamlTypes'
import { markPlan, validPlan, type Plan } from './planState'
import { byTrack, deck, findLesson, lessons, steps, trackKeys } from './content'

export type Rating = 'again' | 'good' | 'easy'
type Memory = { due: number; level: number }
export type SentenceReview = Memory & { day: string }
export interface State {
  version: 1
  plan?:Plan
  course?:CoursePosition
  courseSentences?:Record<string,string>
  pinnedTasks?:string[]
  own?:OwnCard[]
  incidents?:Partial<Record<IncidentId,IncidentDraft>>
  javascript?:Partial<Record<JsId,JsDraft>>
  talks?:Record<string,TalkLog>
  radio?:Record<string,RadioLog>
  reader?:Record<string,ReadingLog>
  dialogs?:Record<string,{day:string;confident:number}>
  check?: {answers:number[];day:string;withText?:number[];practice?:Record<string,{day:string;mark:'help'|'supported'|'independent'}>}
  checkDraft?:number[]
  checkDraftText?:number[]
  goal: number
  name: string
  focus: Track | 'mix'
  last: string
  days: Record<string, number>
  done: Record<string, boolean>
  missed: Record<string, boolean>
  drafts: Record<string, string>
  writingOriginals?: Record<string, string>
  reviews: Record<string, Memory>
  flashDays?:Record<string,string>
  recall?: Record<string, {day:string;independent:boolean}>
  grammatik?: Record<string, SentenceReview & {score:number}>
  syntax?: Record<string, SentenceReview>
  shadow?: Record<string, SentenceReview>
  sql?: Record<string, {query:string;day?:string}>
  yaml?:Record<string,YamlDraft>
  git?:Record<string,GitDraft>
  bookmarks: Record<string, boolean>
}
export const initial = (): State => ({
  version: 1, goal: 5, name: '', focus: 'mix', last: '', days: {},
  done: {}, missed: {}, drafts: {}, reviews: {}, bookmarks: {},
})
export const keyFor = (lesson: Lesson, skill: Skill) => lesson.id + '/' + skill
export const complete = (s: State, l: Lesson) => steps(l).filter(k => s.done[keyFor(l, k)]).length
export const finished = (s: State, l: Lesson) => complete(s, l) === steps(l).length
export const nextStep = (s: State, l: Lesson) => steps(l).find(k => !s.done[keyFor(l, k)]) ?? 'reading'
export function recommended(s: State) {
  const prior = findLesson(s.last)
  if (prior && !finished(s, prior) && (s.focus === 'mix' || prior.track === s.focus)) return prior
  const queue = s.focus === 'mix' ?
    [...lessons].sort((a,b) => byTrack(a.track).indexOf(a) - byTrack(b.track).indexOf(b)) : byTrack(s.focus)
  return queue.find(l => !finished(s, l)) ?? queue[0]
}
export const localDay = (d = new Date()) =>
  [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
export function offset(date: Date, count: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()+count, 12)
}
export function streak(s: State, now = new Date()) {
  let n = 0
  let i = s.days[localDay(now)] ? 0 : -1
  while (s.days[localDay(offset(now,i--))]) n++
  return n
}
export function record(s: State, now = new Date()): State {
  const day = localDay(now)
  return {...s, days: {...s.days, [day]: (s.days[day] || 0) + 1}}
}
export function assess(s: State, l: Lesson, skill: Skill, success: boolean, now = new Date()): State {
  const id = keyFor(l,skill)
  return markPlan({...record(s, now), done: {...s.done,[id]: true}, missed: {...s.missed, [id]: !success}},
    'drill',id,success,localDay(now))
}
export function nextReview(previous:Memory|undefined, rating: Rating, now: number):Memory {
  // An early lapse can bring a longer interval forward. Practising within
  // the resulting ten-minute wait must never push that deadline back.
  if (previous && previous.due > now && (previous.level === 0 || rating !== 'again')) return previous
  const level = rating === 'again' ? 0 : Math.min(7, (previous?.level ?? 0) + (rating === 'easy' ? 2 : 1))
  const due = now + (level ? [0,1,3,7,14,30,60,120][level] * 86400000 : 600000)
  return {level,due}
}
export function schedule(s: State, id: string, rating: Rating, now = Date.now()): State {
  const review = nextReview(s.reviews[id],rating,now)
  return review===s.reviews[id] ? s : {...s, reviews: {...s.reviews, [id]: review}}
}
export const dueCards = (s: State, now = Date.now()) => deck.filter(c => s.reviews[c.id]?.due <= now)
  .sort((a,b) => s.reviews[a.id].due - s.reviews[b.id].due)
export const normalize = (value: string) => value.trim().normalize('NFC').replace(/\s+/gu,' ').toLocaleLowerCase('de')
export const accepted = (value: string, list: string[]) => list.some(v => normalize(v) === normalize(value))
export const dayCard = (date: Date) => deck[Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000) % deck.length]

export const storageKey = 'sprachwerk.b2.v1'
export const sqlLimit=4000
export function saveQuery(s:State,id:string,query:string):State{
  return {...s,sql:{...s.sql,[id]:{...s.sql?.[id],query}}}
}
export function creditSql(s:State,id:string,query:string,now=new Date()):State{
  const day=localDay(now)
  if(s.sql?.[id]?.day===day||s.sql?.[id]?.query!==query)return s
  return {...record(s,now),sql:{...s.sql,[id]:{query,day}}}
}
const validDay = (k: unknown) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && localDay(new Date(k+'T12:00:00')) === k
function validReview(v: unknown) {
  const m = v as Memory
  return !!m && Number.isInteger(m.level) && m.level >= 0 && m.level <= 7 &&
    Number.isSafeInteger(m.due) && m.due >= 0 && m.due < 8640000000000000
}
function validSql(value:unknown){
  const v=value as {query:string;day?:string}
  return !!v&&typeof v.query==='string'&&v.query.length<=sqlLimit&&(v.day===undefined||validDay(v.day))
}
function validArticle(value:unknown){
  const entry=value as ReadingLog
  const index=(i:number,n:number)=>Number.isInteger(i)&&i>=0&&i<n
  return !!entry&&typeof entry.draft==='string'&&entry.draft.length<=summaryLimit&&
    Array.isArray(entry.pinned)&&entry.pinned.length<=5&&new Set(entry.pinned).size===entry.pinned.length&&
    entry.pinned.every(i=>index(i,5))&&Array.isArray(entry.responses)&&entry.responses.length<=3&&
    entry.responses.every(v=>v&&Object.keys(v).length===2&&index(v.choice,3)&&index(v.paragraph,5))&&
    (entry.best===undefined?entry.readDay===undefined&&entry.responses.length<3:index(entry.best,7)&&validDay(entry.readDay!))&&
    (entry.writingDay===undefined||entry.readDay!==undefined&&validDay(entry.writingDay))&&
    Object.keys(entry).every(k=>['draft','pinned','responses','best','readDay','writingDay'].includes(k))
}
function validRadio(value:unknown){
  const entry=value as RadioLog
  const score=(n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=3
  return !!entry&&typeof entry.notes==='string'&&entry.notes.length<=noteLimit&&
    typeof entry.reply==='string'&&entry.reply.length<=replyLimit&&
    typeof entry.checked==='boolean'&&typeof entry.withText==='boolean'&&
    Array.isArray(entry.choices)&&entry.choices.length===3&&
    entry.choices.every(n=>Number.isInteger(n)&&n>=(entry.checked?0:-1)&&n<=2)&&
    (!entry.checked||entry.withText||entry.unaided!==undefined)&&
    (entry.day===undefined?!entry.checked&&entry.best===undefined&&entry.unaided===undefined:
      validDay(entry.day)&&score(entry.best)&&(entry.unaided===undefined||score(entry.unaided)&&entry.unaided<=entry.best!))&&
    Object.keys(entry).every(k=>['notes','reply','choices','checked','withText','day','best','unaided'].includes(k))
}
function validJs(value:unknown){
  if(!value||typeof value!=='object'||Array.isArray(value))return false
  const draft=value as JsDraft
  return Object.keys(draft).every(k=>['source','note','gap','day'].includes(k))&&
    typeof draft.source==='string'&&draft.source.length<=jsLimits.source&&
    typeof draft.note==='string'&&draft.note.length<=jsLimits.note&&
    typeof draft.gap==='string'&&draft.gap.length<=jsLimits.gap&&
    (draft.day===undefined||validDay(draft.day))
}
function validGit(value:unknown){
  const v=value as GitDraft
  return !!v&&Array.isArray(v.commands)&&v.commands.length<=gitLimits.steps&&
    v.commands.every(c=>typeof c==='string'&&c.length<=gitLimits.command&&/^git[ \t]+\S/.test(c)&&!/[\r\n\0]/.test(c))&&
    typeof v.note==='string'&&v.note.length<=gitLimits.note&&
    (v.gap===undefined||typeof v.gap==='string'&&v.gap.length<=100)&&
    (v.day===undefined||validDay(v.day))&&Object.keys(v).every(k=>['day','commands','gap','note'].includes(k))
}
function validYaml(value:unknown){
  const v=value as YamlDraft
  return !!v&&typeof v.source==='string'&&v.source.length<=yamlLimit&&
    (v.comment===undefined||typeof v.comment==='string'&&v.comment.length<=answerLimit)&&
    (v.day===undefined||validDay(v.day))&&Object.keys(v).every(k=>['day','source','comment'].includes(k))
}
function mapOf(obj: unknown, accept: (v: unknown) => boolean, validKey: (k: string) => boolean) {
  return obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.entries(obj).every(([k,v]) => validKey(k) && accept(v))
}
const practiceIds=new Set([
  ...grammarIndex.map(g=>'grammatik:'+g.id),
  ...lessons.flatMap(l=>['shadow','syntax','context','dictation','writing'].map(k=>k+':'+l.id)),
  ...talkIds.map(id=>'vortrag:'+id),
  ...radioIds.map(id=>'radio:'+id),
  ...articleIds.map(id=>'lesen:'+id),
  ...dialogLessons.map(id=>'dialog:'+id),
  ...Object.keys(sqlLessons).map(id=>'sql:'+id),
  ...yamlIds.map(id=>'yaml:'+id),
  ...incidentIds.map(id=>'einsatz:'+id),
  ...jsIds.map(id=>'js:'+id),
  ...gitIds.map(id=>'git:'+id),
  ...['code-01','code-03','code-07','code-08','code-09'].map(id=>'workshop:'+id),
  ...['branches','paths','jobs','reports'].map(id=>'pipelines:'+id),
])

export function toggleTask(s:State,id:string):State{
  if(!practiceIds.has(id))return s
  const pinned=s.pinnedTasks??[]
  return {...s,pinnedTasks:pinned.includes(id)?pinned.filter(item=>item!==id):[id,...pinned]}
}

function validPins(value:unknown){
  return Array.isArray(value)&&value.length<=practiceIds.size&&new Set(value).size===value.length&&
    value.every(id=>practiceIds.has(id))
}

// Some older v1 objects were open to additional properties. Keep those
// backups readable without re-saving their unrecognised data. Apply only
// to freshly parsed JSON, after checking every required field and map key.
function keepFields<T extends object>(value:T, allowed:Record<keyof T,1>) {
  for (const key of Object.keys(value)) {
    if (!Object.hasOwn(allowed,key)) Reflect.deleteProperty(value,key)
  }
}
function stripLegacyExtras(s:State) {
  keepFields(s,{
    version:1, goal:1, name:1, focus:1, last:1, days:1, done:1, missed:1,
    drafts:1, writingOriginals:1, bookmarks:1, pinnedTasks:1, check:1, checkDraft:1, checkDraftText:1, plan:1,
    course:1, courseSentences:1, own:1, reviews:1, flashDays:1, recall:1,
    grammatik:1, syntax:1, shadow:1, dialogs:1, talks:1, reader:1, radio:1,
    sql:1, yaml:1, git:1, javascript:1, incidents:1,
  })
  if (s.check) keepFields(s.check,{answers:1, day:1, withText:1, practice:1})
  if (s.plan) {
    keepFields(s.plan,{day:1, focus:1, items:1, marks:1})
    for (const item of s.plan.items) keepFields(item,{kind:1, id:1, reason:1})
  }
  for (const memory of Object.values(s.reviews)) keepFields(memory,{due:1, level:1})
  for (const group of [s.syntax,s.shadow]) {
    for (const memory of Object.values(group??{})) keepFields(memory,{due:1, level:1, day:1})
  }
  for (const entry of Object.values(s.recall??{})) keepFields(entry,{day:1, independent:1})
  for (const entry of Object.values(s.sql??{})) keepFields(entry,{query:1, day:1})
  // The other record types already reject extra fields in their validators.
}

function validTextUse(value:unknown, through=9){
  return value===undefined||Array.isArray(value)&&value.length<=3&&new Set(value).size===value.length&&
    value.every(number=>[3,6,9].includes(number)&&number<=through)
}

export function decode(text: string): State {
  const s = JSON.parse(text)
  const isBool = (v: unknown) => typeof v === 'boolean'
  const isStep = (k: string) => lessons.some(l => steps(l).some(a => keyFor(l,a) === k))
  const isCard = (k: string) => deck.some(c => c.id === k)
  const validDrafts = (value:unknown) => mapOf(value, v => typeof v === 'string' && v.length <= 8000, k => Boolean(findLesson(k)))
  if (s?.version !== 1 || ![3,5,8,12].includes(s.goal) || typeof s.name !== 'string' || s.name.length > 32 ||
    (s.course!==undefined&&!validPosition(s.course)) ||
    (s.courseSentences!==undefined&&!mapOf(s.courseSentences,v=>typeof v==='string'&&v.length<=sentenceLimit,isChapter)) ||
    (s.own!==undefined&&!validOwn(s.own)) ||
    (s.plan!==undefined&&!validPlan(s.plan,s.own)) ||
    (s.pinnedTasks!==undefined&&!validPins(s.pinnedTasks)) ||
    (s.talks!==undefined&&!mapOf(s.talks,v=>validTalkLog(v,validDay),k=>talkIds.includes(k))) ||
    (s.radio!==undefined&&!mapOf(s.radio,validRadio,k=>Object.hasOwn(radioLessons,k))) ||
    (s.reader!==undefined&&!mapOf(s.reader,validArticle,k=>articleIds.includes(k))) ||
    (s.dialogs!==undefined&&!mapOf(s.dialogs,v=>{
      const m=v as {day:string;confident:number}
      return !!m&&Object.keys(m).length===2&&validDay(m.day)&&Number.isInteger(m.confident)&&m.confident>=0&&m.confident<=3
    },k=>/\/[01]$/.test(k)&&dialogLessons.includes(k.slice(0,-2)))) ||
    (s.check!==undefined && (!Array.isArray(s.check?.answers) || s.check.answers.length!==9 ||
      !s.check.answers.every((v:unknown)=>[0,1,2].includes(v as number)) ||
      !validDay(s.check.day) || !validTextUse(s.check.withText) ||
      (s.check.practice!==undefined&&!mapOf(s.check.practice,v=>{
        const entry=v as {day:string;mark:string}
        return !!entry&&Object.keys(entry).length===2&&validDay(entry.day)&&['help','supported','independent'].includes(entry.mark)
      },k=>/^[1-9]$/.test(k))))) ||
    (s.checkDraft!==undefined&&(!Array.isArray(s.checkDraft)||s.checkDraft.length>8||!s.checkDraft.every((v:unknown)=>[0,1,2].includes(v as number)))) ||
    !['mix', ...trackKeys].includes(s.focus) || !(s.last === '' || findLesson(s.last)) ||
    !validTextUse(s.checkDraftText,(s.checkDraft?.length??0)+1) ||
    !mapOf(s.days, v => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1e9,validDay) ||
    !mapOf(s.done, isBool, isStep) || !mapOf(s.missed, isBool, isStep) ||
    !validDrafts(s.drafts) || (s.writingOriginals!==undefined&&!validDrafts(s.writingOriginals)) ||
    !mapOf(s.bookmarks, isBool, isCard) ||
    (s.grammatik!==undefined&&!mapOf(s.grammatik,v=>{
      const item=v as SentenceReview & {score:number}
      return validReview(item)&&Object.keys(item).length===4&&validDay(item.day)&&
        Number.isInteger(item.score)&&item.score>=0&&item.score<=3
    },k=>!!grammarInfo(k))) ||
    (s.syntax!==undefined && !mapOf(s.syntax,v=>validReview(v) && validDay((v as SentenceReview).day),k=>!!findLesson(k))) ||
    (s.shadow!==undefined && !mapOf(s.shadow,v=>validReview(v) && validDay((v as SentenceReview).day),k=>!!findLesson(k))) ||
    (s.recall!==undefined && !mapOf(s.recall,v=>{
      const item=v as {day:string;independent:boolean}
      return !!item&&validDay(item.day)&&isBool(item.independent)
    },isCard)) ||
    (s.sql!==undefined && !mapOf(s.sql,validSql,k=>Object.hasOwn(sqlLessons,k))) ||
    (s.incidents!==undefined&&!mapOf(s.incidents,v=>validIncident(v,validDay),k=>incidentIds.includes(k as IncidentId))) ||
    (s.javascript!==undefined&&!mapOf(s.javascript,validJs,k=>Object.hasOwn(jsLessons,k))) ||
    (s.git!==undefined&&!mapOf(s.git,validGit,k=>Object.hasOwn(gitLessons,k))) ||
    (s.yaml!==undefined&&!mapOf(s.yaml,validYaml,k=>yamlIds.includes(k))) ||
    (s.flashDays!==undefined&&!mapOf(s.flashDays,validDay,isCard)) ||
    !mapOf(s.reviews,validReview,isCard)) throw new Error('Ungültige Sicherung')
  stripLegacyExtras(s)
  // Match textarea offsets for transferred Windows drafts.
  for(const entry of Object.values<JsDraft>(s.javascript??{})){
    entry.source=entry.source.replace(/\r\n?/g,'\n')
  }
  for(const entry of Object.values<YamlDraft>(s.yaml??{})){
    entry.source=entry.source.replace(/\r\n?/g,'\n')
  }
  return s
}
