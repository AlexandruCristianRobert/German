import { Activity, Presentation, FileCode2, BookOpen, Braces, Headphones, Languages, Mic, NotebookPen, SpellCheck, Bookmark, GitBranch, GitFork, CodeXml, AudioLines, ChevronRight, Blocks, ScanText } from 'lucide-react'
import type { Skill, Track } from './types'
import { type Card, skills } from './content'
import { useStudy } from './store'

export const localTutor = import.meta.env.DEV && location.hostname === '127.0.0.1'
export function GrammarLink({track}:{track?:Track}){
  const {state,now}=useStudy()
  const due=Object.entries(state.grammatik??{}).filter(([id,m])=>(!track||id.startsWith(track+'-'))&&m.due<=now.getTime()).length
  return <a className="activity-link row" href={'#grammatik/'+(track??'mix')}>
    <span className="row tile azure"><ScanText/></span>
    <div className="grow"><strong>Fehlersuche</strong><p className="muted">{due?due+' zur Wiederholung · ':''}Finde Grammatikfehler und verbessere sie.</p></div>
    <ChevronRight/>
  </a>
}
export function SyntaxLink({track}:{track?:Track}){
  const {state,now}=useStudy()
  const due=Object.entries(state.syntax??{}).filter(([id,m])=>(!track||id.startsWith(track+'-'))&&m.due<=now.getTime()).length
  return <a className="activity-link row" href={track?'#syntax/'+track:'#syntax/mix'}>
    <span className="row tile code"><Blocks/></span>
    <div className="grow"><strong>Satzbau</strong><p className="muted">{due?due+' zur Wiederholung · ':''}Ordne Satzteile oder formuliere selbst.</p></div>
    <ChevronRight/>
  </a>
}
export function ShadowLink({track}:{track?:Track}){
  const {state,now}=useStudy()
  const due=Object.entries(state.shadow??{}).filter(([id,m])=>(!track||id.startsWith(track+'-'))&&m.due<=now.getTime()).length
  return <a className="activity-link row" href={'#shadow/'+(track??'mix')}>
    <span className="row tile alltag"><Mic/></span>
    <div className="grow"><strong>Sprechtraining</strong><p className="muted">{due?due+' zur Wiederholung · ':''}Hör zu, sprich nach und vergleiche.</p></div>
    <ChevronRight/>
  </a>
}
export function TalkLink({track}:{track?:Track}){
  return <a className="activity-link row" href={track?'#vortrag/'+track:'#vortrag'}>
    <span className="row tile code"><Presentation/></span>
    <div className="grow"><strong>Kurzvortrag</strong><p className="muted">Sprich zwei Minuten frei und antworte auf eine Rückfrage.</p></div>
    <ChevronRight/>
  </a>
}
export function RadioLink({track}:{track?:Track}){
  return <a className="activity-link row" href={track?'#radio/'+track:'#radio'}>
    <span className="row tile alltag"><Headphones/></span>
    <div className="grow"><strong>Hörstudio</strong><p className="muted">Hör zwei Stimmen zu und prüfe deine Antworten am Tonbeleg.</p></div>
    <ChevronRight/>
  </a>
}
export function ReaderLink({track}:{track?:Track}){
  const {state}=useStudy()
  const count=Object.values(state.reader??{}).filter(log=>log.readDay).length
  return <a className="activity-link row" href={track?'#lesen/'+track:'#lesen'}>
    <span className="row tile alltag"><BookOpen/></span>
    <div className="grow"><strong>Lesestudio</strong><p className="muted">{count&&!track?count+' von 9 gelesen · ':''}Finde Textbelege und fasse den Beitrag zusammen.</p></div>
    <ChevronRight/>
  </a>
}
export function DialogLink({track}:{track?:Track}){
  return <a className="activity-link row" href={'#dialog/'+(track??'mix')}>
    <span className="row tile azure"><Languages/></span>
    <div className="grow"><strong>Dialogtraining</strong><p className="muted">Hör zu, antworte frei und wechsle die Rolle.</p></div>
    <ChevronRight/>
  </a>
}
export function JsLink({track}:{track?:Track}){
  return <a className="activity-link row" href={track==='azure'?'#js/tests':track==='code'?'#js/porto':'#js'}>
    <span className="row tile code"><FileCode2/></span>
    <div className="grow"><strong>JavaScript-Labor</strong><p className="muted">Schreibe Code, teste ihn und begründe die Änderung.</p></div>
    <ChevronRight/>
  </a>
}
export function GitLink({track}:{track?:Track}){
  return <a className="activity-link row" href={track==='azure'?'#git/ticket':track==='code'?'#git/versand':'#git'}>
    <span className="row tile code"><GitFork/></span>
    <div className="grow"><strong>Git-Labor</strong><p className="muted">Simuliere Git-Befehle und informiere dein Team.</p></div>
    <ChevronRight/>
  </a>
}
export function IncidentLink({track}:{track?:Track}){
  return <a className="activity-link row" href={track==='code'?'#einsatz/wiederholung':track==='azure'?'#einsatz/buchung':'#einsatz'}>
    <span className="row tile azure"><Activity/></span>
    <div className="grow"><strong>Störungsanalyse</strong><p className="muted">Prüfe Messwerte und schreibe eine Übergabe.</p></div>
    <ChevronRight/>
  </a>
}
export function YamlLink(){
  return <a className="activity-link row" href="#yaml">
    <span className="row tile azure"><CodeXml/></span>
    <div className="grow"><strong>YAML-Werkstatt</strong><p className="muted">Repariere Azure-Pipelines und erkläre die Änderung.</p></div>
    <ChevronRight/>
  </a>
}
export function SqlLink(){
  return <a className="activity-link row" href="#sql">
    <span className="row tile code"><Braces/></span>
    <div className="grow"><strong>SQL-Labor</strong><p className="muted">Schreibe Abfragen und erkläre die Ergebnisse.</p></div>
    <ChevronRight/>
  </a>
}
const workshops = {
  alltag: {icon:AudioLines,title:'Diktat',label:'Hör zu und vergleiche Wort für Wort.',link:'dictation'},
  code: {icon:CodeXml,title:'Code-Werkstatt',label:'Behebe Fehler und prüfe deine Lösung.',link:'workshop'},
  azure: {icon:GitBranch,title:'Pipeline-Labor',label:'Teste deine YAML-Regeln an echten Beispielen.',link:'pipelines'},
}
export function ActivityLink({track,lessonId}:{track:Track;lessonId?:string}){
  const {icon:Icon,title,label,link}=workshops[track]
  return <a className="activity-link row" href={'#'+link+(track==='alltag'&&lessonId?'/'+lessonId:'')}>
    <span className={'row tile '+track}><Icon/></span>
    <div className="grow"><strong>{title}</strong><p className="muted">{label}</p></div>
    <ChevronRight/>
  </a>
}
export const icons = {
  reading: BookOpen, listening: Headphones, grammar: SpellCheck, lab: Braces, writing: NotebookPen, speaking: Mic, words: Languages,
}
export function SkillIcon({skill}:{skill:Skill}){
  const Icon=icons[skill]
  return <Icon aria-hidden="true"/>
}
export function SkillLinks(){
  return <div className="skill-links">
    {(Object.keys(skills) as Skill[]).filter(s=>s!=='words').map(skill=>
      <a key={skill} href={'#practice/'+skill}><SkillIcon skill={skill}/>{skills[skill]}</a>)}
  </div>
}
export function SaveWord({card}:{card:Card}){
  const {state,set}=useStudy()
  const saved=!!state.bookmarks[card.id]
  return <button className="icon" aria-label={saved?'Aus Merkliste entfernen':'Wort merken'} title={saved?'Von Merkliste entfernen':'Wort merken'} aria-pressed={saved}
    onClick={()=>set(s=>({...s,bookmarks:{...s.bookmarks,[card.id]:!saved}}))}><Bookmark fill={saved?'currentColor':'none'}/></button>
}
