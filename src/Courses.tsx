import { useState } from 'react'
import { Check, ChevronRight, Search } from 'lucide-react'
import type { Lesson, Skill, Track } from './types'
import { lessons, skills, steps, studyGuide, trackKeys, tracks } from './content'
import { complete, finished, keyFor, normalize } from './learning'
import { useStudy } from './store'
import { ActivityLink, DialogLink, ReaderLink, ShadowLink, SkillIcon, SqlLink, SyntaxLink, YamlLink } from './ui'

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
  const [query,change]=useState('')
  const list=lessons.filter(l=>(!track||l.track===track)&&(!skill||steps(l).includes(skill))&&
    normalize([l.title,l.intro,l.reading,l.grammar.sentence,l.lab?.code,...l.words.map(w=>w.de+' '+w.en)].join(' ')).includes(normalize(query)))
  return <main className="narrow stack">
    <h1>{skill?skills[skill]+' üben':'Lektionen'}</h1>
    <div className="tabs row wrap">{[undefined,...trackKeys].filter(t=>!(skill==='lab'&&t==='alltag')).map(t=>
      <a key={t||'all'} aria-current={track===t?'page':undefined} href={(skill?'#practice/'+skill:'#courses')+(t?'/'+t:'')}>{t?tracks[t].title:'Alle'}</a>)}</div>
    {track&&<p>{tracks[track].description} {track==='azure'&&<>Die Prüfung AZ-400 endet am 1. Februar 2027. <a className="text-button" target="_blank" rel="noreferrer" href={studyGuide}>Microsoft Learn</a></>}</p>}
    {((track&&!skill)||skill==='listening'||skill==='lab')&&<div className="panel rows">
      {skill==='listening'?<ActivityLink track="alltag"/>:track?<ActivityLink track={track}/>:<><ActivityLink track="code"/><ActivityLink track="azure"/></>}
      {skill!=='listening'&&track!=='alltag'&&<SqlLink/>}
      {skill!=='listening'&&(!track||track==='azure')&&<YamlLink/>}
    </div>}
    {skill==='reading'&&<div className="panel rows"><ReaderLink track={track}/></div>}
    {skill==='grammar'&&<div className="panel rows"><SyntaxLink track={track}/></div>}
    {(skill==='speaking'||skill==='listening')&&<div className="panel rows"><ShadowLink track={track}/><DialogLink track={track}/></div>}
    <label className="search row"><Search/><input placeholder="Thema, Wort oder Code suchen" aria-label="Lektionen durchsuchen" type="search" value={query} onChange={e=>change(e.target.value)}/></label>
    <div className="panel rows">{list.length?list.map(l=><LessonLink key={l.id} lesson={l} skill={skill}/>):<p>Keine passende Lektion. Versuche ein anderes Stichwort.</p>}</div>
  </main>
}
