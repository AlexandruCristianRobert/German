import { routeCode } from './content/routeCode'
import { routeAzure } from './content/routeAzure'
import { routeAlltag } from './content/routeAlltag'
import { skills } from './content'
import type { State } from './learning'
import { isChapter, sentenceLimit, validPosition, type Chapter, type CourseMode, type CoursePosition } from './routeTypes'
import type { Skill } from './types'
import type { GitId } from './gitTypes'
import type { JsId } from './jsTypes'

export const courses={
  alltag:routeAlltag,code:routeCode,azure:routeAzure,
  mix:routeAlltag.flatMap((chapter,i)=>[chapter,routeCode[i],routeAzure[i]]),
}

export type Outcome='open'|'practised'|'review'
const graded=(done:unknown,repeat=false):Outcome=>!done?'open':repeat?'review':'practised'

// Progress comes from the same records as standalone practice. Entering the
// course, opening a summary or writing a note never grants exercise credit.
export function outcome(s:State,path:string):Outcome{
  const [kind,id,part]=path.split('/')
  switch(kind){
    case 'drill':return graded(s.done[id+'/'+part],s.missed[id+'/'+part])
    case 'grammatik':{
      const item=s.grammatik?.[id]
      return graded(item,item&&item.score<3)
    }
    case 'lesen':{
      const article=s.reader?.[id]
      return graded(article?.readDay,(article?.best??0)<6)
    }
    case 'radio':{
      const episode=s.radio?.[id]
      return graded(episode?.day,(episode?.best??0)<3)
    }
    case 'dialog':{
      if(part!=='a'&&part!=='b')return 'open'
      const attempt=s.dialogs?.[id+'/'+(part==='a'?0:1)]
      return graded(attempt,attempt&&attempt.confident<3)
    }
    case 'vortrag':{
      const attempt=s.talks?.[id]?.last
      return graded(attempt,attempt?.marks.includes(false))
    }
    case 'js':return graded(s.javascript?.[id as JsId]?.day)
    case 'git':return graded(s.git?.[id as GitId]?.day)
    case 'sql':return graded(s.sql?.[id]?.day)
    case 'yaml':return graded(s.yaml?.[id]?.day)
    default:return 'open'
  }
}

const names:Record<string,string>={
  grammatik:'Fehlersuche',lesen:'Lesestudio',radio:'Hörstudio',dialog:'Dialogtraining',
  vortrag:'Kurzvortrag',js:'JavaScript',git:'Git',sql:'SQL',yaml:'Azure Pipelines',
}
export function activity(path:string){
  const [kind,,part]=path.split('/')
  return kind==='drill'?skills[part as Skill]:names[kind]
}
export const chapterPath=(mode:CourseMode,c:Chapter)=>'#kurs/'+mode+'/'+c.id
export const stepPath=(mode:CourseMode,c:Chapter,i:number)=>chapterPath(mode,c)+'/'+(i+1)
export function inspect(s:State,c:Chapter){
  const marks=c.steps.map(step=>outcome(s,step.path))
  const count=marks.filter(m=>m!=='open').length
  return {marks,count,complete:count===c.steps.length,weak:marks.filter(m=>m==='review').length}
}
export function totals(s:State,mode:CourseMode){
  const results=courses[mode].map(c=>inspect(s,c))
  const sum=(field:'count'|'weak')=>results.reduce((a,b)=>a+b[field],0)
  return {done:sum('count'),weak:sum('weak'),chapters:results.filter(x=>x.complete).length,total:results.length*4}
}
export function nextChapter(s:State,mode:CourseMode,after?:Chapter){
  const list=courses[mode]
  const start=after?list.findIndex(c=>c.id===after.id)+1:0
  return [...list.slice(start),...list.slice(0,start)].find(c=>c.id!==after?.id&&!inspect(s,c).complete)
}
export function selectChapter(s:State,mode:CourseMode,slug?:string){
  const list=courses[mode]
  const selected=list.find(c=>c.id===slug)
  if(selected)return selected
  const resume=list.find(c=>c.id===s.course?.chapter)
  if(resume&&!inspect(s,resume).complete)return resume
  return nextChapter(s,mode,resume)??resume??list[0]
}
// Continue the open step on return. After finishing one, take the next
// unfinished step, wrapping to close any earlier gaps before the recap.
export function pendingStep(s:State,c:Chapter,after?:number){
  const {marks}=inspect(s,c)
  const start=after!==undefined?after+1:s.course?.chapter===c.id?s.course.index:0
  for(let n=0;n<marks.length;n++){
    const i=(n+start)%marks.length
    if(marks[i]==='open')return i
  }
  return -1
}
export function nextLink(s:State,mode:CourseMode,c:Chapter,after?:number){
  const i=pendingStep(s,c,after)
  return i===-1?chapterPath(mode,c)+'/ziel':stepPath(mode,c,i)
}
export function remember(s:State,pos:CoursePosition):State{
  const {mode,chapter,index}=pos
  if(!validPosition(pos)||s.course?.chapter===chapter&&s.course.mode===mode&&s.course.index===index)return s
  return {...s,course:{mode,chapter,index}}
}
export function setSentence(s:State,id:string,value:string):State{
  if(!isChapter(id)||value.length>sentenceLimit||value===(s.courseSentences?.[id]??''))return s
  const result={...s.courseSentences,[id]:value}
  if(!value)delete result[id]
  return {...s,courseSentences:result}
}
