import { OwnCapture } from './OwnCapture'
import { fromPassage } from './ownSource'
import { Fragment, useEffect, useRef, useState } from 'react'
import { ChevronLeft, Ear, Eye, MessagesSquare, Volume2, X } from 'lucide-react'
import { tracks } from './content'
import { articleClip, type Article, type CheckQuestion } from './readerTypes'
import { logFor, wordCount } from './readerLogic'
import { Pin } from './ReaderPin'
import { ReadingTasks, SummaryEditor } from './ReadingTasks'
import { useStudy } from './store'
import { localTutor } from './ui'

function useNarration(article:Article){
  const audio=useRef<HTMLAudioElement>(null)
  const [index,select]=useState(0)
  const [playing,play]=useState(false)
  const [rate,pace]=useState(1)
  const [error,warn]=useState(false)
  const [continuous,flow]=useState(true)
  const generation=useRef(0)
  useEffect(()=>{
    const sound=audio.current!
    return ()=>{generation.current++;sound.pause()}
  },[])
  function start(i:number){
    const sound=audio.current!
    const token=++generation.current
    select(i)
    warn(false)
    sound.src='./audio/'+articleClip(article.id,i)
    sound.defaultPlaybackRate=sound.playbackRate=rate
    void sound.play().catch(()=>{if(generation.current===token)warn(true)})
  }
  const controls=<section className="reader-sound stack" aria-label="Vertonter Text">
    <div className="row sound">
      <audio controls ref={audio} preload="metadata" src={'./audio/'+articleClip(article.id,0)}
        aria-label={'Absatz '+(index+1)} onPlay={()=>{play(true);warn(false)}} onPause={()=>play(false)} onError={()=>warn(true)}
        onEnded={()=>{if(continuous&&index<article.paragraphs.length-1)start(index+1);else play(false)}}/>
      <select value={rate} aria-label="Sprechtempo" onChange={e=>{
        const value=Number(e.target.value)
        audio.current!.defaultPlaybackRate=audio.current!.playbackRate=value
        pace(value)
      }}>{[.75,.9,1,1.15,1.3].map(n=><option key={n} value={n}>{n.toLocaleString('de')}×</option>)}</select>
    </div>
    <div className="row between wrap">
      <small role="status">{playing?'Du hörst ':''}Absatz {index+1} von 5</small>
      <label className="row checkbox"><input type="checkbox" checked={continuous} onChange={e=>flow(e.target.checked)}/>Automatisch weiter</label>
    </div>
    {error&&<p role="alert" className="warning">Ton nicht verfügbar. Versuche es mit einer Internetverbindung oder lies den Text.</p>}
  </section>
  return {controls,active:playing?index:-1,start,pause:()=>audio.current?.pause()}
}

function Paragraph({article:a,i,evidence,listen,active}:{
  article:Article;i:number;evidence?:CheckQuestion;listen:()=>void;active:boolean
}){
  const [opened,open]=useState<number>()
  const text=a.paragraphs[i]
  const quote=evidence?.paragraph===i?evidence.quote:undefined
  const begin=quote?text.indexOf(quote):-1
  const end=begin+(quote?.length??0)
  const words=a.words.map(({phrase},index)=>({from:text.indexOf(phrase),index,phrase})).filter(w=>w.from>=0)
    .sort((a,b)=>a.from-b.from)
  const selected=opened===undefined?undefined:a.words[opened]
  const buttons=useRef<(HTMLButtonElement|null)[]>([])
  function range(from:number,to:number){
    if(begin<0||to<=begin||from>=end)return text.slice(from,to)
    const left=Math.max(from,begin),right=Math.min(to,end)
    return <>{text.slice(from,left)}<mark>{text.slice(left,right)}</mark>{text.slice(right,to)}</>
  }
  return <section id={'paragraph-'+i} tabIndex={-1} aria-label={'Absatz '+(i+1)} className={'reader-block'+(active?' audible':'')}>
    <div className="row wrap">
      <strong className="grow">Absatz {i+1}</strong>
      <OwnCapture compact draft={fromPassage(a.track,'lesen/'+a.id,text)} label={'Karte erstellen aus Absatz '+(i+1)}/>
      <button className="icon" aria-label={'Absatz '+(i+1)+' anhören'} title="Ab hier anhören" onClick={listen}><Volume2/></button>
    </div>
    <p className="reader-prose">{words.map(({from,index,phrase},n)=><Fragment key={index}>
      {range(n===0?0:words[n-1].from+words[n-1].phrase.length,from)}
      <button className="reader-word" aria-expanded={opened===index} ref={node=>{buttons.current[index]=node}}
        onClick={()=>open(opened===index?undefined:index)}>{range(from,from+phrase.length)}</button>
    </Fragment>)}{range(words.length?words.at(-1)!.from+words.at(-1)!.phrase.length:0,text.length)}</p>
    {selected&&<div className="reader-definition stack" role="region" aria-label={selected.phrase}>
      <div className="row between">
        <strong>{selected.phrase}</strong>
        <button className="icon" aria-label="Erklärung schließen" onClick={()=>{open(undefined);buttons.current[opened!]?.focus()}}><X/></button>
      </div>
      <p>{selected.meaning}</p><small lang="en">{selected.en}</small>
      <div className="row wrap">
        <Pin article={a} index={opened!}/>
        <OwnCapture key={opened} draft={fromPassage(a.track,'lesen/'+a.id,text,selected.phrase,selected.meaning)}
          label={'Karte erstellen für „'+selected.phrase+'“'}/>
      </div>
    </div>}
  </section>
}

export function ReaderStudy({article:a}:{article:Article}){
  const {state}=useStudy()
  const entry=logFor(state,a.id)
  const [index,ask]=useState(entry.responses.length)
  const current=Math.min(index,entry.responses.length)
  const [taskView,toggle]=useState(entry.responses.length>0||!!entry.draft.trim())
  // Keep the editor mounted while a transferred draft is cleared and rewritten.
  // Native details toggle events may arrive after the first input event.
  const [editing,edit]=useState(!!entry.draft.trim())
  const [listenOnly,hide]=useState(false)
  const voice=useNarration(a)
  const question=entry.responses[current]?a.questions[current]:undefined
  const focus=(id:string)=>requestAnimationFrame(()=>{
    const target=document.getElementById(id)
    if(target&&id==='reader-tasks')target.scrollTop=0
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'start'})
  })
  function showText(paragraph?:number){
    toggle(false)
    if(paragraph!==undefined)hide(false)
    focus(paragraph===undefined?'reader-article':'paragraph-'+paragraph)
  }
  function showTasks(i:number){
    toggle(true)
    ask(i)
    focus('reader-tasks')
  }
  return <main className="reader-study stack">
    <div className="row wrap between">
      <a className="text-button" href="#lesen"><ChevronLeft/>Lesestudio</a>
      <small>{tracks[a.track].title} · {a.genre} · {wordCount(a.paragraphs.join(' '))} Wörter</small>
    </div>
    <h1>{a.title}</h1>
    <div className="reader-switch" role="group" aria-label="Ansicht wechseln">
      <button aria-pressed={!taskView} onClick={()=>showText()}>Text und Ton</button>
      <button aria-pressed={taskView} onClick={()=>showTasks(current)}>{current===3?'Auswertung':'Fragen · '+entry.responses.length+'/3'}</button>
    </div>
    <div className={'reader-layout'+(taskView?' work':'')}>
      <article id="reader-article" className="reader-paper panel stack" tabIndex={-1} aria-label={a.title}>
        {voice.controls}
        <div className="row wrap between">
          <button className="text-button" aria-pressed={listenOnly} onClick={()=>hide(!listenOnly)}>
            {listenOnly?<><Eye/>Text zeigen</>:<><Ear/>Nur hören</>}
          </button>
          <a className="text-button" href="#lesen/gemerkt">Gemerkte Ausdrücke</a>
        </div>
        {listenOnly?<div className="soft stack">
          <p>Der Text ist ausgeblendet. Hör genau hin und merke dir, in welchem Absatz du die Antwort hörst.</p>
          <div className="row wrap">{a.paragraphs.map((_,i)=>
            <button key={i} className="secondary" onClick={()=>voice.start(i)}>Absatz {i+1}</button>)}</div>
        </div>:<>
          <small>Tippe auf einen unterstrichenen Ausdruck, um die Bedeutung nachzuschlagen.</small>
          {a.paragraphs.map((_,i)=><Paragraph article={a} i={i} key={i} evidence={question} active={voice.active===i} listen={()=>voice.start(i)}/>)}
        </>}
        <small>Fiktiver Übungstext · synthetische Stimme</small>
        <div className="row between wrap">
          <button className="secondary" onClick={()=>showTasks(current)}>Zu den Aufgaben</button>
          {localTutor&&<a className="text-button" href={'#tutor/conversation/lesen/'+a.id}><MessagesSquare/>Text mit KI diskutieren</a>}
        </div>
      </article>
      <section id="reader-tasks" tabIndex={-1} aria-label="Aufgaben" className="panel stack reader-tasks">
        {taskView&&voice.active>=0&&<button className="secondary reader-pause" onClick={voice.pause}>Absatz {voice.active+1} pausieren</button>}
        <ReadingTasks key={current} article={a} index={current} showText={showText} move={showTasks}/>
        {(entry.readDay||entry.draft.trim()||editing)&&entry.responses.length<3&&<details onFocusCapture={()=>edit(true)} onChangeCapture={()=>edit(true)}>
          <summary>Kurzfassung bearbeiten</summary>
          <div className="stack"><SummaryEditor article={a}/></div>
        </details>}
        {taskView&&<button className="text-button reader-return" onClick={()=>showText()}><ChevronLeft/>Zurück zum Text</button>}
      </section>
    </div>
  </main>
}
