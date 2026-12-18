import { ArrowRight, BookOpen, CalendarDays, Check, ChevronRight, Clock3, Flame, Layers, ListChecks, PencilLine, RotateCw, Sun, Target } from 'lucide-react'
import { CourseLink } from './CourseLink'
import { lazy, Suspense, useState, useSyncExternalStore } from 'react'
import { byTrack, steps, trackKeys, tracks } from './content'
import { complete, dayCard, dueCards, finished, localDay, offset, recommended, streak } from './learning'
import { useStudy } from './store'
import { Speaker } from './Media'
import { IncidentLink, ActivityLink, TalkLink, DialogLink, GitLink, JsLink, GrammarLink, RadioLink, ReaderLink, SaveWord, ShadowLink, SkillLinks, SqlLink, SyntaxLink, YamlLink } from './ui'

const NotebookReminder=import.meta.env.DEV&&location.hostname==='127.0.0.1'?lazy(()=>import('./NotebookReminder').catch(()=>({default:()=>null}))):null
const Strengthen=lazy(()=>import('./Strengthen').then(m=>({default:m.Strengthen})))
const Pins=lazy(()=>import('./PracticeFinder').then(m=>({default:m.Pins})))
const compact=window.matchMedia('(max-width:1030px)')
function subscribe(listener:()=>void){
  compact.addEventListener('change',listener)
  return ()=>compact.removeEventListener('change',listener)
}

export function Paths() {
  const {state}=useStudy()
  return <div className="paths">{trackKeys.map(track=>{
    const group=byTrack(track)
    const n=group.filter(l=>finished(state,l)).length
    return <a key={track} className={'path '+track} href={'#courses/'+track}>
      <div className="art"><img src={'./'+track+'.svg'} alt=""/></div>
      <div className="path-body">
        <h3>{tracks[track].title}<ChevronRight aria-hidden="true"/></h3>
        <span className="muted">{n} von {group.length} Lektionen</span>
        <div className="bar"><span style={{width:100*n/group.length+'%'}}/></div>
      </div>
    </a>
  })}</div>
}

function Goal(){
  const {state,now}=useStudy()
  const done=state.days[localDay(now)]??0
  const days=streak(state,now)
  return <section className="panel goal">
    <div className="row between"><h2>Tagesziel</h2><a href="#settings" className="text-button">Ändern</a></div>
    <div className="goal-progress row">
      <div className="ring">
        <svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="39" fill="none" stroke="#e9efed" strokeWidth="8"/>
          {done>0&&<circle cx="45" cy="45" r="39" fill="none" stroke="var(--green)" strokeLinecap="round" strokeWidth="8" pathLength="100" strokeDasharray={Math.min(done/state.goal*100,100)+' 100'} transform="rotate(-90 45 45)"/>}</svg>
        <Target/>
      </div>
      <div><h3>{done} von {state.goal} Übungen</h3>
        <p className="muted">{done>=state.goal?'Tagesziel geschafft!':done?'Bleib dran!':'Bereit für den Start?'}</p></div>
    </div>
    <div className="week">
      {['Mo','Di','Mi','Do','Fr','Sa','So'].map((day,i)=>{
        const date=localDay(offset(now,i-((now.getDay()+6)%7)))
        const n=state.days[date]??0
        return <div key={day} className={date===localDay(now)?'today':''} title={date+' · '+n+' Übungen'}>
          {day}<span className={n?'active':''}>{n?<Check/>:null}</span></div>
      })}
    </div>
    <div className="streak row"><Flame fill="#ff9a43" stroke="#e26d29"/><strong>{days} {days===1?'Tag':'Tage'} in Folge</strong></div>
  </section>
}

function DailyWord(){
  const {now}=useStudy()
  const [reveal,show]=useState(false)
  const card=dayCard(now)
  return <section className="daily panel stack">
    <div className="row between"><h2>Wort des Tages</h2><SaveWord card={card}/></div>
    <div><div className="row"><h3>{card.de}</h3>
      <Speaker file={card.lesson.id+'-word-'+card.index} text={card.de}/></div>
      {reveal&&<p lang="en" className="translation">{card.en}</p>}
    </div>
    <p>„{card.example}“</p>
    <button className="text-button" aria-expanded={reveal} onClick={()=>show(!reveal)}>{reveal?'Übersetzung ausblenden':'Übersetzung anzeigen'}</button>
  </section>
}

export function PlanLink(){
  const {state,now}=useStudy()
  const today=localDay(now)
  const plan=state.plan?.day===today?state.plan:undefined
  const left=state.goal-(state.days[today]||0)
  const count=plan?Object.keys(plan.marks).length:0
  const total=plan?.items.length??(left>0?left:3)
  const complete=total===count
  return <a className="panel row daily-invite" href="#plan">
    <span className="row">{complete?<Check/>:<ListChecks/>}</span>
    <div className="grow">
      <strong>{complete?'Tagesrunde geschafft':plan?'Tagesrunde fortsetzen':'Deine Tagesrunde'}</strong>
      <p className="muted">{plan?count+' von '+total+' bearbeitet':left<=0?'Tagesziel erreicht · 3 freiwillige Aufgaben':
        (total===1?'Eine passende Übung für heute':total+' Aufgaben für dein Tagesziel')}</p>
    </div>
    <ChevronRight/>
  </a>
}

function ReviewLinks(){
  const {state,now}=useStudy()
  const due=dueCards(state,now.getTime()).length
  const missed=Object.values(state.missed).filter(Boolean).length
  const practiced=Object.keys(state.recall??{}).filter(id=>state.focus==='mix'||id.startsWith(state.focus+'-')).length
  const personal=(state.own??[]).filter(c=>c.review&&c.review.due<=now.getTime()).length
  const extra=personal+[...Object.values(state.grammatik??{}),...Object.values(state.syntax??{}),...Object.values(state.shadow??{})].filter(r=>r.due<=now.getTime()).length
  return <div className="panel recap">
    <a className="row" href={due?'#words/due':'#words'}><Layers/>Karteikarten <span>{due} fällig</span><ChevronRight/></a>
    <a className="row" href={'#words/context/'+state.focus}><PencilLine/>Wörter im Satz <span>{practiced} geübt</span><ChevronRight/></a>
    <a className="row" href="#progress"><RotateCw/>{extra?'Wiederholen':'Lektionsfehler'} <span>{missed+extra}</span><ChevronRight/></a>
  </div>
}

export function Home(){
  const {state,now}=useStudy()
  const lesson=recommended(state)
  const active=complete(state,lesson)>0 && !finished(state,lesson)
  const mobile=useSyncExternalStore(subscribe,()=>compact.matches)
  const focus=state.focus==='mix'?undefined:state.focus
  const review=<><ReviewLinks/>{NotebookReminder&&<Suspense fallback={null}><NotebookReminder/></Suspense>}{(state.radio||state.reader||state.talks||state.dialogs)&&<Suspense fallback={null}><Strengthen/></Suspense>}</>
  const progress=<><Goal/>{review}{!!state.pinnedTasks?.length&&<Suspense fallback={null}><Pins/></Suspense>}</>
  const time=now.getHours()
  const hello=time<5?'Hallo':time<11?'Guten Morgen':time<18?'Guten Tag':'Guten Abend'
  return <main className="home">
    <div className="greeting row between"><h1>{hello}{state.name.trim()?', '+state.name.trim():''}!</h1>
      <span className="row muted"><CalendarDays/>{now.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}</span>
    </div>
    <div className="dashboard">
      <div className="home-main">
        <section className={'hero '+lesson.track}>
          <div className="hero-text">
            <div className="tag"><Sun/>{active?'Weiterlernen':'Deine Tageslektion'}</div>
            <h2>{lesson.title}</h2><p>{lesson.intro}</p>
            <div className="meta row"><span><Clock3/> {lesson.lab?'15':'12'} Min.</span><span><BookOpen/> {steps(lesson).length} Übungen</span></div>
            <a className="primary" href={'#lesson/'+lesson.id}>{active?'Fortsetzen':'Lektion starten'} <ArrowRight/></a>
          </div>
          <img className="scene" src={lesson.track==='alltag'?'./berlin.svg':'./'+lesson.track+'.svg'} alt=""/>
        </section>
        <PlanLink/>
        {mobile&&<div className="today-mobile">{progress}</div>}
        <section className="paths-section">
          <div className="row between section-title"><h2>Deine Lernpfade</h2><a className="text-button" href="#courses">Alle Lektionen <ChevronRight/></a></div>
          <Paths/>
          <CourseLink/>
        </section>
        <section className="targeted">
          <div className="row between section-title"><h2>Gezielt üben</h2><a href="#check" className="text-button">B2-Kurzcheck <ChevronRight/></a></div>
          <SkillLinks/>
        </section>
        <section className="home-tools">
          <div className="row between section-title"><h2>Praktische Übungen</h2><a href="#ueben" className="text-button">Übungen finden <ChevronRight/></a></div>
          <div className="tools-menu panel">
            <section><h3>Sprachpraxis</h3>
              <ReaderLink track={focus}/>
              <RadioLink track={focus}/>
              <SyntaxLink track={focus}/>
              <GrammarLink track={focus}/>
              <ShadowLink track={focus}/>
              <DialogLink track={focus}/>
              <TalkLink track={focus}/>
              <ActivityLink track="alltag"/>
            </section>
            <section><h3>Programmieren &amp; Azure</h3>
              <ActivityLink track="code"/>
              <JsLink track={focus}/>
              <SqlLink/>
              <GitLink/>
              <ActivityLink track="azure"/>
              <YamlLink/>
              <IncidentLink track={focus}/>
            </section>
          </div>
        </section>
      </div>
      <aside className="home-side">
        {!mobile&&<Goal/>}
        <DailyWord/>
        {!mobile&&review}
        {!mobile&&!!state.pinnedTasks?.length&&<Suspense fallback={null}><Pins/></Suspense>}
      </aside>
    </div>
  </main>
}
