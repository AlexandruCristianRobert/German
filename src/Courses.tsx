import { CourseLink } from './CourseLink'
import { useState } from 'react'
import { useSearchReturn } from './useSearchReturn'
import { Check, ChevronRight, Search } from 'lucide-react'
import type { Lesson, Skill, Track } from './types'
import { lessons, skills, steps, studyGuide, trackKeys, tracks } from './content'
import { complete, finished, keyFor, normalize, recommended } from './learning'
import { useStudy } from './store'
import { IncidentLink, ActivityLink, TalkLink, DialogLink, GitLink, JsLink, GrammarLink, RadioLink, ReaderLink, ShadowLink, SkillIcon, SqlLink, SyntaxLink, YamlLink } from './ui'

export function LessonLink({lesson:l,skill,repeat=false}:{lesson:Lesson;skill?:Skill;repeat?:boolean}){
  const {state}=useStudy()
  const done=skill?state.done[keyFor(l,skill)]:finished(state,l)
  const Heading=repeat?'h3':'h2'
  return <a className="lesson-link row" href={skill?'#drill/'+l.id+'/'+skill:'#lesson/'+l.id}>
    <span className={'tile '+l.track}>{skill?<SkillIcon skill={skill}/>:<img src={'./'+l.track+'.svg'} alt=""/>}</span>
    <div className="grow">
      <small>{tracks[l.track].full}{skill?' · '+skills[skill]:''}</small>
      <Heading>{l.title}</Heading>
      {!repeat && <p className="muted">{l.intro}</p>}
    </div>
    {!repeat && (done?<Check aria-label="Erledigt"/>:!skill&&<small>{complete(state,l)}/{steps(l).length}</small>)}
    <ChevronRight aria-hidden="true"/>
  </a>
}

export function Courses({track,skill}:{track?:Track;skill?:Skill}){
  const {state}=useStudy()
  const {main,saved,remember}=useSearchReturn()
  const [query,change]=useState(saved?.query??'')
  const dictation=skill==='listening'||(!skill&&track==='alltag')
  const lessonId=dictation&&track?recommended({...state,focus:track}).id:undefined
  const term=normalize(query)
  const list=lessons.filter(l=>(!track||l.track===track)&&(!skill||steps(l).includes(skill))&&
    normalize([l.title,l.intro,l.reading,l.grammar.sentence,l.lab?.code,...l.words.map(w=>w.de+' '+w.en)].join(' ')).includes(term))
  return <main className="narrow stack" ref={main} onClick={remember({query})}>
    <div className="row between wrap">
      <h1>{skill?skills[skill]+' üben':'Lektionen'}</h1>
      <a className="text-button" href={track?'#ueben/'+track:'#ueben'}>Übungen finden<ChevronRight aria-hidden="true"/></a>
    </div>
    <nav aria-label="Lernpfad wählen" className="tabs row wrap">{[undefined,...trackKeys].filter(t=>!(skill==='lab'&&t==='alltag')).map(t=>
      <a key={t||'all'} aria-current={track===t?'page':undefined} href={(skill?'#practice/'+skill:'#courses')+(t?'/'+t:'')}>{t?tracks[t].title:'Alle'}</a>)}</nav>
    {!skill&&<CourseLink track={track}/>}
    {track&&<p>{tracks[track].description} {track==='azure'&&<>Die Prüfung AZ-400 endet am 1. Februar 2027. <a className="text-button" target="_blank" rel="noreferrer" href={studyGuide}>Microsoft Learn</a></>}</p>}
    {((track&&!skill)||skill==='listening'||skill==='lab')&&<div className="panel rows">
      {dictation?<ActivityLink track="alltag" lessonId={lessonId}/>:track?<ActivityLink track={track}/>:<><ActivityLink track="code"/><ActivityLink track="azure"/></>}
      {skill!=='listening'&&track!=='alltag'&&<><JsLink track={track}/><SqlLink/><GitLink track={track}/><IncidentLink track={track}/></>}
      {skill!=='listening'&&(!track||track==='azure')&&<YamlLink/>}
    </div>}
    {skill==='reading'&&<div className="panel rows"><ReaderLink track={track}/></div>}
    {skill==='grammar'&&<div className="panel rows"><SyntaxLink track={track}/><GrammarLink track={track}/></div>}
    {(skill==='speaking'||skill==='listening')&&<div className="panel rows">{skill==='listening'&&<RadioLink track={track}/>}<ShadowLink track={track}/><DialogLink track={track}/>{skill==='speaking'&&<TalkLink track={track}/>}</div>}
    <label className="search row"><Search/><input placeholder="Thema, Wort oder Code suchen" aria-label="Lektionen durchsuchen" type="search" value={query} onChange={e=>change(e.target.value)}/></label>
    <div className="panel rows">{list.length?list.map(l=><LessonLink key={l.id} lesson={l} skill={skill}/>):<p>Keine passende Lektion. Versuche ein anderes Stichwort.</p>}</div>
  </main>
}
