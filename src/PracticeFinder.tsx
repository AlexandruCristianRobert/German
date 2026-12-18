import { useMemo, useRef, useState } from 'react'
import { Activity, ArrowDown, ArrowRight, AudioLines, Blocks, BookOpen, Braces, CodeXml, FileCode, GitBranch, GitFork, Headphones, Languages, Megaphone, Mic, Presentation, NotebookPen, Pin, ScanText, Search, X } from 'lucide-react'
import { tracks, trackKeys } from './content'
import { toggleTask } from './learning'
import { practiceIndex, type PracticeItem, type PracticeKind } from './practiceIndex'
import { clearFilters, formats, kinds, practiceStatus, searchPractice, type Filters } from './practiceLogic'
import { useSearchReturn } from './useSearchReturn'
import { useStudy } from './store'
import './finder.css'

const icons={
  einsatz:Activity,vortrag:Presentation,radio:Headphones,js:FileCode,git:GitFork,grammatik:ScanText,lesen:BookOpen,dialog:Languages,dictation:AudioLines,syntax:Blocks,shadow:Mic,
  writing:NotebookPen,context:Megaphone,sql:Braces,workshop:CodeXml,pipelines:GitBranch,yaml:FileCode,
}
const size=12
const identity=(item:PracticeItem)=>item.title+' · '+formats[item.kind]

export function Pins(){
  const {state}=useStudy()
  const pins=state.pinnedTasks??[]
  return <section className="panel pinned-home">
    <div className="row between wrap"><h2>Angeheftet</h2>
      <a className="text-button" href="#ueben/gemerkt">Alle ({pins.length})<ArrowRight/></a>
    </div>
    {pins.slice(0,3).map(id=>{
      const item=practiceIndex.find(r=>r.id===id)
      if(!item)return null
      const Icon=icons[item.kind]
      return <a className="row saved-shortcut" key={id} href={item.href}>
        <Icon size={20}/><div><small>{formats[item.kind]}</small><strong>{item.title}</strong></div>
      </a>
    })}
  </section>
}

function Result({item,pinned,remove}:{item:PracticeItem;pinned:boolean;remove:()=>void}){
  const {state,set,now}=useStudy()
  const Icon=icons[item.kind]
  const status=practiceStatus(state,item,now.getTime())
  const label=pinned?'Von „Heute“ entfernen':'Auf „Heute“ anheften'
  return <li className="finder-item panel">
    <a className="finder-open" href={item.href}>
      <span className={'tile '+item.track}><Icon size={23}/></span>
      <div>
        <small>{formats[item.kind]} · {tracks[item.track].title}</small>
        <h2>{item.title}</h2>
        <p>{item.description}</p>
        <div className="row wrap between">
          <strong className="row">Üben<ArrowRight size={17}/></strong>
          {status&&<span className="badge">{status}</span>}
        </div>
      </div>
    </a>
    <button className="icon finder-pin" aria-label={label+' · '+identity(item)} title={label} aria-pressed={pinned}
      onClick={()=>{
        set(s=>toggleTask(s,item.id))
        if(pinned)remove()
      }}><Pin fill={pinned?'currentColor':'none'}/></button>
  </li>
}

export default function PracticeFinder({start}:{start?:string}){
  const {state}=useStudy()
  const {main,saved,remember}=useSearchReturn()
  const [filters,filter]=useState<Filters>(()=>({
    query:saved?.query??'',
    track:trackKeys.find(k=>k===(saved?.track??start))??'',
    kind:kinds.find(k=>k===saved?.kind)??'',
    pinnedOnly:saved?.pinnedOnly??start==='gemerkt',
  }))
  const [limit,show]=useState(saved?.limit??size)
  const search=useRef<HTMLInputElement>(null)
  const pinFilter=useRef<HTMLButtonElement>(null)
  const {query,kind,track,pinnedOnly}=filters
  const pins=state.pinnedTasks
  const list=useMemo(()=>searchPractice(filters,pins),[filters,pins])
  const visible=list.slice(0,limit)
  const filtered=!!(query||track||kind||pinnedOnly)
  const reset=()=>{
    filter(clearFilters)
    show(size)
    search.current?.focus()
  }
  function change(update:Partial<Filters>){
    filter(prior=>({...prior,...update}))
    show(size)
  }
  function more(){
    show(limit+size)
    requestAnimationFrame(()=>main.current?.querySelectorAll<HTMLAnchorElement>('.finder-open')[limit]?.focus())
  }
  function removed(index:number){
    if(!pinnedOnly)return
    requestAnimationFrame(()=>{
      const buttons=main.current?.querySelectorAll<HTMLButtonElement>('.finder-pin')
      const next=buttons?.[index]??buttons?.[index-1]??pinFilter.current
      next?.focus()
    })
  }
  return <main className="finder stack" ref={main} onClick={remember({...filters,limit})}>
    <div className="row wrap between">
      <h1>Übungen finden</h1>
      <a className="text-button" href={track?'#courses/'+track:'#courses'}>Zu den Lektionen<ArrowRight/></a>
    </div>
    <section aria-label="Suche und Filter" className="finder-controls panel stack">
      <label className="search row"><Search/>
        <input ref={search} id="practice-search" type="search" value={query} maxLength={120} autoComplete="off"
          placeholder="Thema, Wort oder Code suchen" aria-label="Übungen durchsuchen" onChange={event=>change({query:event.target.value})}/>
      </label>
      <div className="finder-filters">
        <label>Lernpfad
          <select value={track} onChange={e=>change({track:e.target.value as Filters['track']})}>
            <option value="">Alle Lernpfade</option>
            {trackKeys.map(t=><option key={t} value={t}>{tracks[t].title}</option>)}
          </select>
        </label>
        <label>Übungsform
          <select value={kind} onChange={e=>change({kind:e.target.value as PracticeKind|''})}>
            <option value="">Alle Übungsformen</option>
            {kinds.map(k=><option key={k} value={k}>{formats[k]}</option>)}
          </select>
        </label>
        <button ref={pinFilter} className="secondary" aria-pressed={pinnedOnly} onClick={()=>change({pinnedOnly:!pinnedOnly})}>
          <Pin/>Angeheftet ({pins?.length??0})
        </button>
      </div>
      <div className="row wrap between finder-tips">
        {filtered?<button className="text-button" onClick={reset}><X/>Filter zurücksetzen</button>:
          <div className="row wrap"><small>Probier mal</small>{['Konjunktiv','Python','AZ-400'].map(word=>
            <button className="text-button" key={word} onClick={()=>{change({query:word});search.current?.focus()}}>{word}</button>)}</div>}
        <small className="row"><Pin size={16}/>Deine Favoriten erscheinen auf „Heute“.</small>
      </div>
    </section>
    <div className="row between wrap">
      <strong role="status">{list.length===1?'1 Übung':list.length+' Übungen'}</strong>
      {list.length>size&&<small>{visible.length} von {list.length} angezeigt</small>}
    </div>
    {list.length?<ul className="finder-grid">{visible.map((item,i)=>
      <Result key={item.id} item={item} pinned={!!pins?.includes(item.id)} remove={()=>removed(i)}/>)}</ul>:
      <div className="panel stack">
        {pinnedOnly&&!pins?.length?<><h2>Noch nichts angeheftet</h2>
          <p>Wähle das Stecknadelsymbol bei einer Übung. Die letzten drei findest du direkt auf „Heute“.</p></>:
          <><h2>Keine passende Übung</h2><p>Versuche ein einzelnes Wort oder ändere den Lernpfad.</p></>}
        <button className="secondary" onClick={reset}>Alle Übungen anzeigen</button>
      </div>}
    {limit<list.length&&<button className="secondary finder-more" onClick={more}>Mehr anzeigen<ArrowDown/></button>}
  </main>
}
