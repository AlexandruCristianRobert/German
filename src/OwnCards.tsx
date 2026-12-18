import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, BookPlus, ChevronDown, Layers, Pencil, PencilLine, Plus, Search, Trash2 } from 'lucide-react'
import { findLesson, trackKeys, tracks } from './content'
import { articles } from './content/reader'
import { radioById } from './content/radio'
import { useStudy } from './store'
import { blankDraft, type OwnCard, type OwnDraft } from './ownTypes'
import { cleanDraft, gapParts, queueOwn, removeOwn } from './ownLogic'
import { nextName, searchOwn } from './ownSource'
import { OwnPractice } from './OwnPractice'
import { useOwnEditor } from './OwnCapture'
import type { Track } from './types'
import './own.css'

const filters={all:'Alle',due:'Fällig',fresh:'Neu'}
const examples:OwnDraft[]=[
  {track:'alltag',term:'infrage kommen',meaning:'als Möglichkeit geeignet sein',example:'Da wir erst im Mai einziehen können, kommt nur die zweite Wohnung infrage.',gap:'infrage'},
  {track:'code',term:'nachvollziehen',meaning:'einen Gedankengang oder Ablauf verstehen',example:'Anhand der Protokolle kann ich den Fehler jetzt nachvollziehen.',gap:'nachvollziehen'},
  {track:'azure',term:'unter Vorbehalt',meaning:'nur unter einer bestimmten Bedingung',example:'Die Freigabe gilt unter Vorbehalt, bis alle Tests bestanden sind.',gap:'unter Vorbehalt'},
]
type Mode='term'|'gap'
type Round={cards:OwnCard[];mode:Mode}
const size=6

function source(origin?:string){
  if(!origin)return
  const [kind,id]=origin.split('/')
  if(kind==='lesen'){
    const a=articles.find(a=>a.id===id)
    if(a)return {title:a.title,href:'#lesen/'+a.id}
  }
  if(kind==='radio'){
    const b=radioById(id)
    if(b)return {title:b.title,href:'#radio/'+b.id}
  }
  const lesson=findLesson(id)
  if(lesson&&(kind==='lesson'||kind==='hoeren'))return {
    title:lesson.title, href:'#drill/'+lesson.id+(kind==='lesson'?'/reading':'/listening'),
  }
}

function Example({card:c}:{card:OwnCard}){
  const parts=gapParts(c)
  return <p>{parts.length?parts.map((text,i)=><Fragment key={i}>
    {i>0&&<mark>{c.gap}</mark>}{text}
  </Fragment>):c.example}</p>
}

function Item({card,now,show,open,edit,remove,practice}:{
  card:OwnCard;now:number;show:boolean;open:()=>void;edit:()=>void;remove:()=>void;practice:(mode:Mode)=>void
}){
  const origin=source(card.origin)
  return <li className="own-item" aria-label={card.term}>
    <button className="own-title" id={'custom-'+card.id} aria-expanded={show} onClick={open}>
      <span><strong>{card.term}</strong><span className="muted">{card.meaning}</span></span>
      <span className={card.review&&card.review.due<=now?'own-due':'muted'}>{nextName(card.review,now)}</span>
      <ChevronDown size={18}/>
    </button>
    {show&&<div className="own-detail stack">
      <div className="row wrap between">
        <small>{tracks[card.track].title}{card.gap?' · Mit Lücke':''}</small>
        {origin&&<a className="text-button" href={origin.href}>{origin.title}<ArrowUpRight/></a>}
      </div>
      {card.example&&<Example card={card}/>}
      <div className="row wrap">
        <button className="secondary" onClick={()=>practice('term')}>Ausdruck üben</button>
        {card.gap&&<button className="secondary" onClick={()=>practice('gap')}>Lücke üben</button>}
      </div>
      <div className="row between wrap">
        <button className="text-button" onClick={edit}><Pencil/>Bearbeiten</button>
        <button className="text-button own-remove" onClick={remove}><Trash2/>Löschen</button>
      </div>
    </div>}
  </li>
}

function matchingCards(cards:OwnCard[],query:string,track:Track|'all'){
  const words=searchOwn(query).split(' ').filter(Boolean)
  return cards.filter(card=>{
    if(track!=='all'&&track!==card.track)return false
    const text=searchOwn([card.term,card.meaning,card.example,tracks[card.track].title].join(' '))
    return words.every(w=>text.includes(w))
  })
}
function batch(cards:OwnCard[],now:number){
  const queue=queueOwn(cards,now)
  return (queue.length?queue:[...cards].sort((a,b)=>a.review!.due-b.review!.due)).slice(0,size)
}

export default function OwnCards({due}:{due:boolean}){
  const {state,set,now,error}=useStudy()
  const cards=state.own??[]
  const timestamp=now.getTime()
  const [query,search]=useState('')
  const [track,filter]=useState<Track|'all'>('all')
  const [status,choose]=useState<keyof typeof filters>(due?'due':'all')
  const show=useOwnEditor()
  const [round,start]=useState<Round>()
  const [active,expand]=useState('')
  const [message,notify]=useState('')
  const [limit,more]=useState(24)
  const focus=useRef('')
  const heading=useRef<HTMLHeadingElement>(null)
  const matches=matchingCards(cards,query,track)
  const lists={
    all:matches,
    due:queueOwn(matches.filter(c=>c.review),timestamp),
    fresh:matches.filter(c=>!c.review),
  }
  const visible=lists[status]
  const terms=batch(visible,timestamp)
  const gaps=batch(visible.filter(c=>c.gap),timestamp)
  const ready=(items:OwnCard[])=>items.some(c=>!c.review||c.review.due<=timestamp)
  useLayoutEffect(()=>{
    if(!focus.current||round)return
    const target=document.getElementById(focus.current)??heading.current
    focus.current=''
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'nearest'})
  })
  function launch(mode:Mode,items:OwnCard[],id:string){
    focus.current=id
    notify('')
    start({cards:items,mode})
  }
  function reset(){
    search('')
    filter('all')
    choose('all')
    more(24)
  }
  function edit({draft,previous}:{draft:OwnDraft;previous?:OwnCard}){
    show({initial:draft,previous,done:(card,index)=>{
      if(!previous||!matchingCards([card],query,track).length||status!=='all')reset()
      more(Math.max(previous?limit:24,index+1))
      expand(card.id)
      focus.current='custom-'+card.id
      notify(previous?'Änderungen gespeichert.':'Karte gespeichert.')
    }})
  }
  function remove(card:OwnCard,index:number){
    if(!confirm('„'+card.term+'“ und den zugehörigen Wiederholungsplan löschen?'))return
    const next=visible[index+1]??visible[index-1]
    focus.current=next?'custom-'+next.id:'own-add'
    set(s=>removeOwn(s,card))
    expand('')
    notify('Karte entfernt.')
  }
  if(round)return <main className="narrow stack">
    <OwnPractice cards={round.cards} mode={round.mode} close={()=>start(undefined)}/>
  </main>

  return <main className="narrow stack own-library">
    <a className="text-button" href="#words"><ArrowLeft/>Zum Wortschatz</a>
    <div className="row between wrap">
      <div><h1 ref={heading} tabIndex={-1}>Eigene Karten</h1>
        {cards.length>0&&<p className="muted">{cards.length===1?'1 Karte':cards.length+' Karten'} · {cards.filter(c=>c.review&&c.review.due<=timestamp).length} fällig</p>}
      </div>
      <button id="own-add" className="primary" aria-haspopup="dialog" onClick={()=>edit({
        draft:blankDraft(track!=='all'?track:state.focus==='mix'?'alltag':state.focus),
      })}><Plus/>Neue Karte</button>
    </div>
    {message&&!error&&<p className="own-notice" role="status">{message}</p>}
    {!cards.length?<section className="panel stack own-empty">
      <div className="own-intro row">
        <span className="tile alltag"><BookPlus/></span>
        <h2>Welche Wendung möchtest du behalten?</h2>
      </div>
      <p>Trage einen Ausdruck mit seiner Bedeutung ein. Mit einem Beispielsatz kannst du die passende Form später als Lücke üben.</p>
      <h3>Mit einem Beispiel anfangen</h3>
      <div className="own-samples">
        {examples.map(item=><button key={item.track} className="row between" onClick={()=>edit({draft:item})} aria-haspopup="dialog">
          <span><small>{tracks[item.track].title}</small><strong>{item.term}</strong></span><Plus size={19}/>
        </button>)}
      </div>
      <p>Oder übernimm einen Ausdruck aus dem <a href="#lesen">Lesestudio</a>, einem <a href="#radio">Hörbeitrag</a> oder einer <a href="#practice/reading">Lektion</a>.</p>
    </section>:<section className="panel stack own-box">
      <div className="vocab-tools">
        <label className="vocab-search">
          <Search size={19} aria-hidden="true"/>
          <input type="search" aria-label="Eigene Karten durchsuchen" placeholder="Karten durchsuchen"
            value={query} onChange={event=>{search(event.target.value);more(24)}}/>
        </label>
        <select aria-label="Lernpfad filtern" value={track}
          onChange={event=>{filter(event.target.value as Track|'all');more(24)}}>
          <option value="all">Alle Lernpfade</option>
          {trackKeys.map(t=><option key={t} value={t}>{tracks[t].title}</option>)}
        </select>
      </div>
      <div className="vocab-filters" role="group" aria-label="Eigene Karten filtern">
        {(Object.keys(filters) as (keyof typeof filters)[]).map(k=><button type="button" aria-pressed={status===k}
          key={k} onClick={()=>{choose(k);more(24)}}>{filters[k]} <span>{lists[k].length}</span></button>)}
      </div>
      {visible.length?<><div className="own-train">
        <button id="own-terms" className="primary" onClick={()=>launch('term',terms,'own-terms')}>
          <Layers/>{terms.length===1?'1 Ausdruck':terms.length+' Ausdrücke'} {ready(terms)?'üben':'vorzeitig üben'}
        </button>
        {!!gaps.length&&<button id="own-gaps" className="secondary" onClick={()=>launch('gap',gaps,'own-gaps')}>
          <PencilLine/>{gaps.length===1?'1 Lücke':gaps.length+' Lücken'} {ready(gaps)?'üben':'vorzeitig üben'}
        </button>}
      </div>
      <ul className="vocab-list">
        {visible.slice(0,limit).map((card,i)=><Item key={card.id} card={card} now={timestamp} show={active===card.id}
          open={()=>{expand(active===card.id?'':card.id);notify('')}}
          edit={()=>edit({draft:cleanDraft(card),previous:card})} remove={()=>remove(card,i)}
          practice={mode=>launch(mode,[card],'custom-'+card.id)}/>)}
      </ul>
      {limit<visible.length&&<button className="secondary" onClick={()=>more(limit+24)}>Weitere Karten anzeigen</button>}
      </>:<>
        <p role="status">{status==='due'?'Zurzeit sind keine passenden Karten fällig.':'Keine passenden Karten gefunden.'}</p>
        <button className="secondary" onClick={reset}>Alle Karten anzeigen</button>
      </>}
    </section>}
    <details className="panel own-help">
      <summary>Wie werden meine Karten wiederholt?</summary>
      <p>Eine Runde enthält bis zu sechs Karten aus deiner Auswahl. Zuerst kommen fällige, dann neue Karten. Die Lückenrunde verwendet nur Karten mit einer Lücke.</p>
      <p>Mit „Nochmal“ siehst du die Karte in zehn Minuten wieder. „Gewusst“ und „Leicht“ verlängern die Abstände erst ab dem Fälligkeitstermin. Beide Übungsformen teilen sich den Plan. Für das Tagesziel zählt jede Karte einmal am Tag.</p>
      <p>Deine Karten bleiben in diesem Browser. Zum Übertragen findest du die Sicherung in den <a href="#settings">Einstellungen</a>.</p>
    </details>
  </main>
}
