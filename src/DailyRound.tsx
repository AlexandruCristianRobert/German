import { lazy, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, RotateCw, Target } from 'lucide-react'
import { deck, findLesson, skills, trackKeys, tracks } from './content'
import { grammarInfo, grammarTopics } from './grammarIndex'
import { suggest, type PlanItem, type PlanReason } from './dailyPlan'
import CheckCue from './CheckCue'
import { Exercise, LessonContext } from './Lesson'
import { localDay } from './learning'
import { planKey, validPlan, type Plan } from './planState'
import { useStudy } from './store'
import type { OwnCard } from './ownTypes'
import type { Skill } from './types'
import { SkillIcon } from './ui'
import './daily.css'

const PlannedOwn=lazy(()=>import('./OwnPractice').then(m=>({default:m.PlannedOwn})))
const Shadow=lazy(()=>import('./Shadow'))
const PlannedGrammar=lazy(()=>import('./Grammar').then(m=>({default:m.PlannedGrammar})))
const PlannedSyntax=lazy(()=>import('./Syntax').then(m=>({default:m.PlannedSyntax})))
const RecallPrompt=lazy(()=>import('./Recall').then(m=>({default:m.RecallPrompt})))

const reasons:Record<PlanReason,string>={
  due:'Wiederholung fällig', missed:'Zuletzt unsicher', check:'Aus dem Kurzcheck',
  continue:'Angefangen', new:'Neu für dich', refresh:'Auffrischen',
}
const path=(item:PlanItem)=>item.kind+'/'+item.id
const link=(item:PlanItem)=>'#plan/'+path(item)
function context(item:PlanItem,cards?:OwnCard[]){
  if(item.kind==='own'){
    const own=cards?.find(c=>c.id===item.id)
    return {own,skill:'words' as Skill,title:'Eigene Karte',track:own?.track??'alltag' as const,label:own?.meaning??'Karte nicht mehr verfügbar'}
  }
  const [id,step]=item.id.split('/')
  const card=item.kind==='recall'?deck.find(c=>c.id===id):undefined
  const grammar=item.kind==='grammatik'?grammarInfo(id):undefined
  const lesson=card?.lesson??findLesson(id)
  if(grammar)return {skill:'grammar' as Skill,title:'Fehlersuche',track:grammar.track,label:grammarTopics[grammar.topic]}
  if(!lesson)throw Error('Missing lesson in daily round')
  const skill:Skill=item.kind==='drill'?step as Skill:item.kind==='recall'?'words':item.kind==='syntax'?'grammar':'speaking'
  const title=item.kind==='syntax'?'Satzbau':item.kind==='shadow'?'Sprechtraining':card?'Wörter im Satz':skills[skill]
  return {lesson,card,skill,title,track:lesson.track,label:card?.en??lesson.title}
}

function Task({round,index,expired}:{round:Plan;index:number;expired:boolean}){
  const item=round.items[index]
  const {state}=useStudy()
  const {lesson,skill,card,title,track,label,own}=context(item,state.own)
  const [reviewing]=useState(()=>round.items.every(i=>round.marks[planKey(i)]))
  const later=round.items.slice(index+1)
  const next=expired?undefined:reviewing?later.find(i=>round.marks[planKey(i)]==='practice'):
    [...later,...round.items.slice(0,index)].find(i=>!round.marks[planKey(i)])
  const destination=next?link(next):'#plan'
  function advance(){location.hash=destination}
  return <main className="narrow stack">
    <div className="row between wrap">
      <a className="text-button" href="#plan"><ChevronLeft/>Zur Tagesrunde</a>
      {next&&<a className="text-button" href={destination}>Später<ChevronRight/></a>}
    </div>
    <div className="round-title">
      <small>Aufgabe {index+1} von {round.items.length} · {tracks[track].title} · {reasons[item.reason]}</small>
      <h1>{item.kind==='drill'?label:title}</h1>
    </div>
    {expired&&<p role="status" className="soft">Ein neuer Tag hat begonnen. Du kannst diese Aufgabe noch abschließen und danach die neue Runde starten.</p>}
    {item.reason==='check'&&item.kind==='drill'&&<CheckCue target={item.id}/>}
    {lesson&&item.kind==='drill'&&<LessonContext lesson={lesson} skill={skill}/>}
    {lesson&&item.kind==='drill'&&<Exercise lesson={lesson} skill={skill} advance={advance}/>}
    {own&&<PlannedOwn card={own} advance={advance}/>}
    {card&&<div className="recall"><RecallPrompt card={card} last={false} onNext={advance}/></div>}
    {item.kind==='shadow'&&<Shadow start={item.id} advance={advance}/>}
    {item.kind==='grammatik'&&<PlannedGrammar id={item.id} advance={advance}/>}
    {item.kind==='syntax'&&<PlannedSyntax id={item.id} advance={advance}/>}
  </main>
}

export default function DailyRound({route}:{route:string}){
  const {state,set,now}=useStudy()
  const day=localDay(now)
  const active=state.plan?.day===day?state.plan:undefined
  const [choice,choose]=useState<Plan['focus']>()
  const focus=choice??active?.focus??state.focus
  // Keep the open task mounted when the local calendar day changes.
  const [opened]=useState(()=>active?.items.some(i=>path(i)===route)?active:undefined)
  const round=opened&&opened.day!==day?opened:active
  const index=round?.items.findIndex(i=>path(i)===route)??-1
  if(route.startsWith('own/')&&(index<0||!state.own?.some(c=>route==='own/'+c.id)))return <main className="narrow stack">
    <h1>Deine Tagesrunde</h1>
    <p role="status" className="soft">Diese Karte ist nicht mehr in deiner Runde. Deine anderen Ergebnisse bleiben erhalten.</p>
    <a className="primary" href="#plan"><ChevronLeft/>Zur Tagesrunde</a>
  </main>
  if(round&&index>=0)return <Task key={route} round={round} index={index} expired={round.day!==day}/>

  const done=state.days[day]??0
  const left=state.goal-done
  const marks=active?.marks??{}
  const kept=active?.items.filter(i=>marks[planKey(i)])??[]
  const count=active?.items.length??(left>0?left:3)
  const unchanged=active&&focus===active.focus
  const items=unchanged?active.items:[
    ...kept,...suggest({...state,focus},now,count-kept.length,kept.map(planKey)),
  ]
  const upcoming=items.find(i=>!marks[planKey(i)])
  const revisit=items.filter(i=>marks[planKey(i)]==='practice')
  function open(item:PlanItem){
    if(!unchanged)set(s=>{
      const plan={day,items,focus,marks}
      return validPlan(plan,s.own)?{...s,plan}:s
    })
    location.hash=link(item)
  }
  return <main className="narrow stack">
    <div className="row between wrap">
      <a className="text-button" href="#home"><ChevronLeft/>Heute</a>
      <span className="badge"><Target/>Tagesziel · {done} / {state.goal}</span>
    </div>
    <section className="panel stack round-intro">
      <div className="round-title">
        <h1>{upcoming?'Deine Tagesrunde':'Tagesrunde geschafft!'}</h1>
        <p>{!upcoming?revisit.length?'Wiederhole die markierten Aufgaben, wenn du noch etwas üben möchtest.':'Alle Aufgaben gelöst. Morgen wartet eine neue Runde auf dich.':
          active?'Du kannst jederzeit pausieren. Deine bearbeiteten Aufgaben bleiben beim Wechsel des Lernpfads erhalten.':
          (left<=0?'Dein Ziel ist erreicht. Lust auf eine Extrarunde? ':'')+'Die Auswahl berücksichtigt deine Fehler, fällige Wiederholungen und den B2-Kurzcheck.'}</p>
      </div>
      {upcoming?<div className="round-actions">
        <label>Lernpfad für diese Runde
          <select value={focus} onChange={e=>choose(e.target.value as Plan['focus'])}>
            <option value="mix">Alle Lernpfade</option>
            {trackKeys.map(k=><option key={k} value={k}>{tracks[k].title}</option>)}
          </select>
        </label>
        <button className="primary" onClick={()=>open(upcoming)}>
          {!active?'Runde starten':unchanged?'Runde fortsetzen':'Anpassen und fortsetzen'}<ArrowRight/>
        </button>
      </div>:<div className="row wrap">
        {revisit.length>0&&<button className="primary" onClick={()=>open(revisit[0])}>Noch einmal üben<RotateCw/></button>}
        <a className="secondary" href="#progress">Zum Fortschritt<ArrowRight/></a>
      </div>}
    </section>
    <section className="panel round-queue">
      <div className="row between wrap">
        <h2>{active?'Deine Aufgaben':'Vorschau'}</h2>
        <small aria-live="polite">{kept.length} von {items.length} bearbeitet</small>
      </div>
      <ol>{items.map(item=>{
        const {skill,card,title,track,label}=context(item,state.own)
        const mark=marks[planKey(item)]
        return <li key={planKey(item)}>
          <button className="row" onClick={()=>open(item)}>
            <span className={'row tile '+track}><SkillIcon skill={skill}/></span>
            <span className="grow">
              <small>{title} · {tracks[track].title}</small>
              <strong className={item.kind==='own'?'round-meaning':undefined} lang={card?'en':undefined}>{label}</strong>
            </span>
            <span className={'row round-reason '+(mark??'')}>
              {mark==='ok'?<><Check/>Gelöst</>:mark==='practice'?<><RotateCw/>Noch üben</>:reasons[item.reason]}
            </span>
            <ChevronRight/>
          </button>
        </li>
      })}</ol>
    </section>
  </main>
}
