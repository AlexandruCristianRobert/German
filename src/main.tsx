import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, ChartNoAxesColumn, House, Layers, MessagesSquare, Search, Settings as Gear } from 'lucide-react'
import { Provider } from './store'
import { findLesson, skills, steps, trackKeys } from './content'
import type { Skill, Track } from './types'
import { localTutor } from './ui'
import { Home } from './Home'
import { OwnHost } from './OwnCapture'
import { LessonView } from './Lesson'
import { Vocabulary } from './Vocabulary'
import '@fontsource-variable/dm-sans'
import './styles.css'

const Tutor=import.meta.env.DEV?lazy(()=>import('./Tutor')):null
const GuidedCourse=lazy(()=>import('./GuidedCourse'))
const Courses=lazy(()=>import('./Courses').then(m=>({default:m.Courses})))
const CheckCue=lazy(()=>import('./CheckCue'))
const Checkup=lazy(()=>import('./Checkup').then(m=>({default:m.Checkup})))
const Dictation=lazy(()=>import('./Dictation').then(m=>({default:m.Dictation})))
const Progress=lazy(()=>import('./Personal').then(m=>({default:m.Progress})))
const Settings=lazy(()=>import('./Personal').then(m=>({default:m.Settings})))
const Grammar=lazy(()=>import('./Grammar'))
const Syntax=lazy(()=>import('./Syntax'))
const IncidentLab=lazy(()=>import('./IncidentLab'))
const JsLab=lazy(()=>import('./JsLab'))
const SqlLab=lazy(()=>import('./SqlLab'))
const OwnCards=lazy(()=>import('./OwnCards'))
const Talk=lazy(()=>import('./Talk'))
const Radio=lazy(()=>import('./Radio'))
const GitLab=lazy(()=>import('./GitLab'))
const YamlLab=lazy(()=>import('./YamlLab'))
const Shadow=lazy(()=>import('./Shadow'))
const Dialogs=lazy(()=>import('./Dialogs'))
const Reader=lazy(()=>import('./Reader'))
const Finder=lazy(()=>import('./PracticeFinder'))
const DailyRound=lazy(()=>import('./DailyRound'))
const Pipelines=lazy(()=>import('./Pipelines').then(m=>({default:m.Pipelines})))
const Workshop=lazy(()=>import('./Workshop').then(m=>({default:m.Workshop})))
const routes=[
  {id:'home',label:'Heute',Icon:House},
  {id:'courses',label:'Lektionen',Icon:BookOpen},
  {id:'words',label:'Wortschatz',Icon:Layers},
  {id:'progress',label:'Fortschritt',Icon:ChartNoAxesColumn},
  ...(localTutor?[{id:'tutor',label:'KI-Tutor',Icon:MessagesSquare}]:[]),
]
function Page({path}:{path:string}){
  const [section,id,option,context]=path.split('/')
  const lesson=findLesson(id)
  const filter=(section==='courses'?id:option) as Track
  const track=trackKeys.includes(filter)?filter:undefined
  if(section==='kurs')return <Suspense fallback={<main>Dein Kurs wird geladen …</main>}><GuidedCourse mode={id} chapter={option} action={context} page={route=><Page path={route}/>}/></Suspense>
  if(section==='check')return <Checkup start={id}/>
  if(section==='plan')return <Suspense fallback={<main>Deine Runde wird zusammengestellt …</main>}><DailyRound route={path.slice(5)}/></Suspense>
  if(section==='grammatik')return <Suspense fallback={<main>Fehlersuche wird geladen …</main>}><Grammar start={id} filter={option}/></Suspense>
  if(section==='syntax')return <Suspense fallback={<main>Satzbau wird geladen …</main>}><Syntax filter={id}/></Suspense>
  if(section==='ueben')return <Suspense fallback={<main>Übungen werden geladen …</main>}><Finder start={id}/></Suspense>
  if(section==='workshop')return <Suspense fallback={<main>Code-Werkstatt wird geladen …</main>}><Workshop exercise={id}/></Suspense>
  if(section==='einsatz')return <Suspense fallback={<main>Messwerte werden geladen …</main>}><IncidentLab exercise={id}/></Suspense>
  if(section==='js')return <Suspense fallback={<main>JavaScript-Labor wird geladen …</main>}><JsLab exercise={id}/></Suspense>
  if(section==='sql')return <Suspense fallback={<main>SQL-Labor wird geladen …</main>}><SqlLab exercise={id}/></Suspense>
  if(section==='vortrag')return <Suspense fallback={<main>Vortrag wird geladen …</main>}><Talk start={id}/></Suspense>
  if(section==='radio')return <Suspense fallback={<main>Hörstudio wird geladen …</main>}><Radio start={id} scope={option}/></Suspense>
  if(section==='git')return <Suspense fallback={<main>Git-Labor wird geladen …</main>}><GitLab exercise={id}/></Suspense>
  if(section==='yaml')return <Suspense fallback={<main>YAML-Werkstatt wird geladen …</main>}><YamlLab exercise={id}/></Suspense>
  if(section==='shadow')return <Suspense fallback={<main>Sprechtraining wird geladen …</main>}><Shadow start={id} topic={option}/></Suspense>
  if(section==='dialog')return <Suspense fallback={<main>Dialoge werden geladen …</main>}><Dialogs start={id} side={option}/></Suspense>
  if(section==='lesen')return <Suspense fallback={<main>Lesestudio wird geladen …</main>}><Reader start={id}/></Suspense>
  if(section==='pipelines')return <Suspense fallback={<main>Pipeline-Labor wird geladen …</main>}><Pipelines exercise={id}/></Suspense>
  if(section==='dictation')return <Dictation lessonId={id}/>
  if(section==='courses')return <Courses track={track}/>
  if(section==='practice'&&Object.hasOwn(skills,id))return <Courses skill={id as Skill} track={track}/>
  if(section==='lesson'&&lesson)return <LessonView lesson={lesson} resume={steps(lesson).find(k=>k===option)}/>
  if(section==='drill'&&lesson&&steps(lesson).includes(option as Skill))return <LessonView lesson={lesson} only={option as Skill} cue={context==='check'?<CheckCue target={id+'/'+option}/>:undefined}/>
  if(section==='eigen')return <Suspense fallback={<main>Deine Karten werden geladen …</main>}><OwnCards due={id==='faellig'}/></Suspense>
  if(section==='words')return <Vocabulary filter={id||''} scope={option}/>
  if(section==='progress')return <Progress/>
  if(section==='settings')return <Settings/>
  if(section==='tutor'&&localTutor&&Tutor)return <Suspense fallback={<main>KI-Tutor wird geladen …</main>}><Tutor lesson={option} mode={id} contextId={context} from={path.split('/')[4]}/></Suspense>
  return <Home/>
}
const routeTitles:Record<string,string>={
  kurs:'B2-Kurs',grammatik:'Fehlersuche',check:'B2-Kurzcheck',plan:'Tagesrunde',syntax:'Satzbau',workshop:'Code-Werkstatt',einsatz:'Störungsanalyse',sql:'SQL-Labor',js:'JavaScript-Labor',
  eigen:'Eigene Karten',radio:'Hörstudio',vortrag:'Kurzvortrag',git:'Git-Labor',yaml:'YAML-Werkstatt',shadow:'Sprechtraining',dialog:'Dialogtraining',lesen:'Lesestudio',
  pipelines:'Pipeline-Labor',dictation:'Diktat',settings:'Einstellungen',ueben:'Übungen finden',
}
const route=(hash:string)=>hash.slice(1)||'home'
function App(){
  const [{path,visit},setRoute]=useState(()=>({path:route(location.hash),visit:0}))
  const section=path.split('/')[0]
  const active=section==='eigen'?'words':section==='plan'?'home':['kurs','lesson','drill','practice','check','pipelines','workshop','dictation','syntax','grammatik','einsatz','js','sql','yaml','git','shadow','dialog','lesen','radio','vortrag','ueben'].includes(section)?'courses':section
  useEffect(()=>{
    function navigate(event:HashChangeEvent){
      // Even a rapid round trip must unmount recordings and other temporary state.
      const path=route(new URL(event.newURL).hash)
      setRoute(previous=>({path,visit:previous.visit+1}))
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange',navigate)
    return ()=>window.removeEventListener('hashchange',navigate)
  },[])
  useEffect(()=>{
    document.querySelector<HTMLElement>('#content')?.focus({preventScroll:true})
    const title=Object.hasOwn(routeTitles,section)?routeTitles[section]:routes.find(r=>r.id===active)?.label??'Heute'
    document.title=title+' · Sprachwerk B2'
  },[active,section,visit])
  return <>
    <header className="site-head">
      <div className="shell">
        <a className="logo" href="#home"><img src="./mark.svg" alt=""/>Sprachwerk</a>
        <nav className="main-nav" aria-label="Hauptmenü">
          {routes.map(({id,label,Icon})=><a href={'#'+id} key={id} aria-current={active===id?'page':undefined}><Icon/>{label}</a>)}
        </nav>
        <div className="tools row">
          <a className="icon" aria-label="Übungen suchen" title="Übungen suchen" href="#ueben"
            onClick={()=>{if(section==='ueben')document.getElementById('practice-search')?.focus()}}><Search/></a>
          <span className="level row"><i role="img" aria-label="Deutsch"/>B2</span>
          <a className="icon" aria-label="Einstellungen" title="Einstellungen" href="#settings"><Gear/></a>
        </div>
      </div>
    </header>
    <div id="content" tabIndex={-1}><OwnHost><Suspense fallback={<main>Ansicht wird geladen …</main>}><Page key={visit} path={path}/></Suspense></OwnHost></div>
  </>
}
createRoot(document.getElementById('root')!).render(<Provider><App/></Provider>)
if(import.meta.env.PROD&&'serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}))
}
