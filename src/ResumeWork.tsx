import { blocker, draftFor } from './incidentLogic'
import { incidents } from './content/incidents'
import { criteria } from './talkPractice'
import { talks } from './content/talks'
import { Activity, Presentation, FileCode2, BookOpen, Braces, Headphones, ChevronRight, CodeXml, GitFork, NotebookPen, type LucideIcon } from 'lucide-react'
import { lessons } from './content'
import { broadcasts } from './content/radio'
import { jsTasks } from './content/javascript'
import { gitTasks } from './content/git'
import { articles } from './content/reader'
import { sqlExercises } from './content/sql'
import { yamlTasks } from './content/yaml'
import { keyFor } from './learning'
import { useStudy } from './store'
import { Strengthen } from './Strengthen'
import { practiceAgain } from './recommendPractice'

type Entry={
  title:string
  href:string
  status?:string
  completed:boolean
  preview?:{id:string;text:string;original?:string}
}

function WorkLink({item}:{item:Entry}){
  const {title,href,status,preview}=item
  if(preview)return <div className="resume-writing">
    <details>
      <summary id={preview.id}>{title}</summary>
      <p className="prewrap">{preview.text.trim()?preview.text:preview.original}</p>
      {preview.original&&<p><small>Erste Fassung zum Vergleichen gespeichert.</small></p>}
    </details>
    <a className="text-button" href={href} aria-describedby={preview.id}>Bearbeiten</a>
  </div>
  return <a className="row resume-link" href={href}>
    <span className="grow"><strong>{title}</strong><small>{status}</small></span>
    <ChevronRight size={18} aria-hidden="true"/>
  </a>
}

function Group({title,Icon,items}:{title:string;Icon:LucideIcon;items:Entry[]}){
  if(!items.length)return null
  const ordered=[...items.filter(x=>!x.completed),...items.filter(x=>x.completed)]
  return <div className="resume-group">
    <h3 className="row"><Icon size={19} aria-hidden="true"/>{title}</h3>
    {ordered.slice(0,2).map(item=><WorkLink item={item} key={item.href}/>)}
    {items.length>2&&<details className="resume-more">
      <summary>Weitere anzeigen ({items.length-2})</summary>
      {ordered.slice(2).map(item=><WorkLink item={item} key={item.href}/>)}
    </details>}
  </div>
}

// A credit date records an earlier success. The saved code may have changed since then.
function labStatus(day?:string){
  return day?'Zuletzt gelöst am '+day.split('-').reverse().join('.'):'Entwurf bearbeiten'
}

export default function ResumeWork(){
  const {state}=useStudy()
  const writing=lessons.flatMap(l=>{
    const text=state.drafts[l.id]??''
    const original=state.writingOriginals?.[l.id]
    if(!text.trim()&&!original)return []
    const key=keyFor(l,'writing')
    return [{
      title:l.title,href:'#drill/'+key,completed:!!state.done[key]&&!state.missed[key],
      preview:{id:'draft-'+l.id,text,original},
    }]
  })
  const reading=articles.flatMap(a=>{
    const entry=state.reader?.[a.id]
    if(!entry||(!entry.responses.length&&!entry.draft.trim()))return []
    const remaining=entry.responses.length<a.questions.length
    const status=remaining?'Frage '+(entry.responses.length+1)+' von '+a.questions.length:
      entry.writingDay?'Kurzfassung überarbeiten':entry.draft.trim()?'Kurzfassung fortsetzen':'Kurzfassung schreiben'
    return [{title:a.title,href:'#lesen/'+a.id,status,completed:!remaining&&!!entry.writingDay}]
  })
  const sql=sqlExercises.flatMap(item=>{
    const entry=state.sql?.[item.id]
    if(!entry||(!entry.day&&(!entry.query.trim()||entry.query===item.starter)))return []
    return [{title:item.title,href:'#sql/'+item.id,status:labStatus(entry.day),completed:!!entry.day}]
  })
  const yaml=yamlTasks.flatMap(item=>{
    const entry=state.yaml?.[item.id]
    if(!entry||(!entry.day&&!entry.comment?.trim()&&(!entry.source.trim()||entry.source===item.starter)))return []
    return [{title:item.title,href:'#yaml/'+item.id,status:labStatus(entry.day),completed:!!entry.day}]
  })
  const speeches=talks.flatMap(t=>{
    const log=state.talks?.[t.id]
    if(!log)return []
    const focus=log.last&&criteria[log.last.marks.indexOf(false)]
    const status=focus?'Noch üben · '+focus[0]:log.last?'Zuletzt geübt am '+log.last.day.split('-').reverse().join('.'):'Stichpunkte bearbeiten'
    return [{title:t.title,href:'#vortrag/'+t.id,status,completed:!!log.last&&!focus}]
  })
  const radio=broadcasts.flatMap(b=>{
    const log=state.radio?.[b.id]
    if(!log)return []
    const status=log.checked?'Auswertung · Bestwert '+log.best+'/3':log.choices.filter(n=>n>=0).length+' von 3 beantwortet'
    return [{title:b.title,href:'#radio/'+b.id,status,completed:log.checked}]
  })
  const cases=incidents.flatMap(task=>{
    const log=state.incidents?.[task.id]&&draftFor(state,task)
    if(!log)return []
    const completed=!!log.day&&log.stage===4&&!blocker(task,log)
    return [{title:task.title,href:'#einsatz/'+task.id,status:completed?labStatus(log.day):'Schritt '+(log.stage+1)+' von 5',completed}]
  })
  const javascript=jsTasks.flatMap(item=>{
    const draft=state.javascript?.[item.id]
    if(!draft)return []
    return [{title:item.title,href:'#js/'+item.id,status:labStatus(draft.day),completed:!!draft.day}]
  })
  const git=gitTasks.flatMap(item=>{
    const draft=state.git?.[item.id]
    if(!draft||(!draft.day&&!draft.commands.length&&!draft.note.trim()))return []
    const status=draft.day?labStatus(draft.day):draft.gap?'Teamnachricht bearbeiten':'Simulation fortsetzen'
    return [{title:item.title,href:'#git/'+item.id,status,completed:!!draft.day}]
  })
  // A retry can also be a saved draft. Keep one link with both the result
  // and its current progress so it stays clear where to resume.
  const pending=new Set(practiceAgain(state).map(item=>'#'+item.kind+'/'+item.id))
  const statuses=new Map<string,string>()
  function separate(entries:Entry[]){
    return entries.filter(item=>{
      if(!pending.has(item.href))return true
      if(item.status&&(!item.href.startsWith('#radio/')||!item.completed))statuses.set(item.href,item.status)
      return false
    })
  }
  const texts=separate(reading), episodes=separate(radio), presentations=separate(speeches)
  const review=<Strengthen expand statuses={statuses}/>
  if(!cases.length&&!writing.length&&!texts.length&&!sql.length&&!yaml.length&&!git.length&&!episodes.length&&!javascript.length&&!presentations.length)return review
  return <>{review}<section className="panel stack resume-work" aria-labelledby="resume-heading">
    <h2 id="resume-heading">Weiterarbeiten</h2>
    <div className="resume-groups">
      <Group title="Deine Texte" Icon={NotebookPen} items={writing}/>
      <Group title="Kurzvortrag" Icon={Presentation} items={presentations}/>
      <Group title="Hörstudio" Icon={Headphones} items={episodes}/>
      <Group title="Lesestudio" Icon={BookOpen} items={texts}/>
      <Group title="SQL-Labor" Icon={Braces} items={sql}/>
      <Group title="Störungsanalyse" Icon={Activity} items={cases}/>
      <Group title="JavaScript-Labor" Icon={FileCode2} items={javascript}/>
      <Group title="Git-Labor" Icon={GitFork} items={git}/>
      <Group title="YAML-Werkstatt" Icon={CodeXml} items={yaml}/>
    </div>
  </section></>
}
