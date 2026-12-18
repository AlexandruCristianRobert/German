import { OwnCapture } from './OwnCapture'
import { fromPassage } from './ownSource'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, Headphones } from 'lucide-react'
import { trackKeys, tracks } from './content'
import { articles } from './content/reader'
import { GermanKeys } from './GermanKeys'
import { ReaderArt } from './ReaderArt'
import { ReaderStudy } from './ReaderStudy'
import { logFor, wordCount } from './readerLogic'
import { Pin } from './ReaderPin'
import type { Article } from './readerTypes'
import { useStudy } from './store'
import './reader.css'

const cardId=(position:number)=>'saved-expression-'+position

function Cloze({article:a,index,position,onRemove}:{
  article:Article;index:number;position:number;onRemove:()=>void
}){
  const id=cardId(position)
  const word=a.words[index]
  const [before,after]=a.paragraphs.find(p=>p.includes(word.phrase))!.split(word.phrase)
  const [value,edit]=useState('')
  const [shown,show]=useState(false)
  const editor=useRef<HTMLInputElement>(null)
  const feedback=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    if(shown)feedback.current?.focus()
  },[shown])
  const clean=(s:string)=>s.normalize('NFC').trim().replace(/\s+/gu,' ')
  const same=clean(value)===clean(word.phrase)
  return <div className="panel stack" role="group" id={id} tabIndex={-1} aria-labelledby={id+'-title'}>
    <h2 className="reader-sr" id={id+'-title'}>Ausdruck {position+1} aus „{a.title}“</h2>
    <div className="row wrap between">
      <a className="text-button" href={'#lesen/'+a.id}>{a.title}<ArrowRight/></a>
      <Pin article={a} index={index} description={id+'-title '+id+'-clue'} onRemove={onRemove}/>
    </div>
    <p id={id+'-context'} className="reader-prose">{before}{shown?<mark>{word.phrase}</mark>:
      <><span className="reader-sr"> Lücke </span><span aria-hidden="true"> ____ </span></>}{after}</p>
    <p id={id+'-clue'}>{word.meaning} · <span lang="en">{word.en}</span></p>
    {shown&&<OwnCapture draft={fromPassage(a.track,'lesen/'+a.id,before+word.phrase+after,word.phrase,word.meaning)}
      label={'Karte erstellen für „'+word.phrase+'“'}/>}
    <form className="stack" onSubmit={e=>{e.preventDefault();show(true)}}>
      <label>Ausdruck aus dem Text
        <input ref={editor} spellCheck={false} autoComplete="off" autoCapitalize="off" maxLength={140} value={value}
          aria-describedby={id+'-title '+id+'-clue '+id+'-context'}
          onChange={e=>{edit(e.target.value);show(false)}}/>
      </label>
      <GermanKeys editor={editor} change={v=>{edit(v);show(false)}}/>
      {!shown?<button className="secondary">{value.trim()?'Mit dem Original vergleichen':'Wortlaut zeigen'}</button>:
        <div className={'feedback '+(same?'good':'review')}>
          <strong ref={feedback} tabIndex={-1}>{same?'Genau wie im Text!':'Im Text steht „'+word.phrase+'“.'}</strong>
          <p>Hier vergleichst du den genauen Wortlaut. Andere Formulierungen können ebenfalls passen.</p>
          <button type="button" className="text-button" onClick={()=>{edit('');show(false);requestAnimationFrame(()=>editor.current?.focus())}}>Noch einmal üben</button>
        </div>}
    </form>
  </div>
}

function Catalog({start}:{start?:string}){
  const {state}=useStudy()
  const focus=trackKeys.find(k=>k===start)
  const saved=start==='gemerkt'
  const list=articles.filter(a=>!focus||a.track===focus)
  const words=articles.flatMap(a=>logFor(state,a.id).pinned.map(index=>({a,index})))
  const removed=useRef<number|null>(null)
  useLayoutEffect(()=>{
    if(removed.current===null)return
    // The following card takes the removed card's place. At the end, fall back to the previous one.
    const target=words.length?cardId(Math.min(removed.current,words.length-1)):'reader-empty-link'
    removed.current=null
    document.getElementById(target)?.focus()
  },[words.length])
  return <main className={'stack reader-catalog'+(saved?' narrow':'')}>
    <a className="text-button" href="#practice/reading"><ChevronLeft/>Lesen</a>
    <div className="row between wrap"><h1>Lesestudio</h1>
      <span className="badge">{articles.filter(a=>state.reader?.[a.id]?.readDay).length} von {articles.length} gelesen</span>
    </div>
    <p>Lies oder hör einen Beitrag, belege deine Antworten mit Textstellen und schreib eine Kurzfassung. Alle Geschichten sind für diese Übungen erfunden.</p>
    <nav className="tabs row wrap" aria-label="Lesetexte">
      <a href="#lesen" aria-current={!saved&&!focus?'page':undefined}>Alle</a>
      {trackKeys.map(t=><a href={'#lesen/'+t} aria-current={focus===t?'page':undefined} key={t}>{tracks[t].title}</a>)}
      <a href="#lesen/gemerkt" aria-current={saved?'page':undefined}>Gemerkte Ausdrücke ({words.length})</a>
    </nav>
    {saved?<>
      {!words.length?<div className="panel stack">
        <p>Tippe beim Lesen auf einen unterstrichenen Ausdruck und wähle „Ausdruck merken“. Hier kannst du ihn dann im Originalsatz ergänzen.</p>
        <a id="reader-empty-link" className="secondary" href="#lesen">Zu den Texten</a>
      </div>:words.map(({a,index},position)=><Cloze key={a.id+index} article={a} index={index}
        position={position} onRemove={()=>{removed.current=position}}/>)}
    </>:<div className="reader-shelf">{list.map(a=>{
      const log=logFor(state,a.id)
      return <a className="reader-cover panel" key={a.id} href={'#lesen/'+a.id}>
        <ReaderArt article={a}/>
        <div>
          <small>{tracks[a.track].title} · {a.genre}</small>
          <h2>{a.title}</h2><p>{a.teaser}</p>
          <div className="row between wrap">
            <small className="row"><Headphones size={17}/>{wordCount(a.paragraphs.join(' '))} Wörter</small>
            <strong className="row">
              {log.responses.length===3?<><Check size={18}/>{pointsLabel(log.best)}</>:
                log.responses.length||log.draft?'Weiterlesen':'Öffnen'}<ArrowRight size={17}/>
            </strong>
          </div>
        </div>
      </a>
    })}</div>}
  </main>
}
const pointsLabel=(n=0)=>n+' / 6 Punkte'

export default function Reader({start}:{start?:string}){
  const article=articles.find(a=>a.id===start)
  return article?<ReaderStudy article={article}/>:<Catalog start={start}/>
}
