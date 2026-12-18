import { CourseNext } from './CourseNext'
import { OwnCapture } from './OwnCapture'
import { fromPassage } from './ownSource'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, Headphones, MessagesSquare, NotebookPen, Pause, Play, RotateCcw, X } from 'lucide-react'
import { trackKeys, tracks } from './content'
import { broadcasts, radioById, radioLesson } from './content/radio'
import { GermanKeys } from './GermanKeys'
import { clockLabel, completeChoices, radioEntry, radioWords, scoreRadio, updateRadio, type RadioAction } from './radioPractice'
import { noteLimit, replyLimit, type Broadcast, type RadioLog } from './radioTypes'
import timing from './radioTiming.json'
import { Clip, useBroadcast, type RadioControls } from './RadioPlayer'
import { useStudy } from './store'
import { localTutor } from './ui'
import './radio.css'

function Catalog({start}:{start?:string}){
  const {state}=useStudy()
  const track=trackKeys.find(k=>k===start)
  const episodes=broadcasts.filter(b=>!track||radioLesson(b).track===track)
  const finished=episodes.filter(b=>state.radio?.[b.id]?.best!==undefined)
  return <main className="stack radio-index">
    <div className="row between wrap">
      <h1 className="row"><Headphones/>Hörstudio</h1>
      <span className="badge">{finished.length} von {episodes.length} ausgewertet</span>
    </div>
    <p>Hör beim ersten Mal auf die Hauptaussage. Beim zweiten Mal achte auf Einzelheiten und die Haltung der beiden Personen. Alle Gespräche sind erfunden und mit zwei synthetischen Stimmen vertont.</p>
    <nav className="tabs row wrap" aria-label="Lernpfad wählen">
      {[undefined,...trackKeys].map(t=><a key={t??'mix'} href={t?'#radio/'+t:'#radio'}
        aria-current={track===t?'page':undefined}>{t?tracks[t].title:'Alle'}</a>)}
    </nav>
    <div className="radio-shelf">
      {episodes.map(b=>{
        const log=state.radio?.[b.id]
        const path=radioLesson(b).track
        const media=timing[b.id]
        return <a className="panel radio-card" href={'#radio/'+b.id+(track?'/'+track:'')} key={b.id}>
          <div className={'radio-cover '+path}>
            <span className="row between"><b>{tracks[path].title}</b><span>{clockLabel(media.points[6])}</span></span>
            <div className="row" aria-hidden="true">
              <span className="radio-disc"><Play/></span>
              <svg viewBox="0 0 336 50" preserveAspectRatio="none">
                {media.wave.map((height,i)=><rect key={i} x={i*3} y={25-height/4} width="2" height={Math.max(1,height/2)} rx="1"/>)}
              </svg>
            </div>
          </div>
          <div className="radio-description">
            <h2>{b.title}</h2><p>{b.intro}</p>
            <span className="row between">{log?.checked?'Auswertung öffnen':log?'Weiterüben':'Zum Gespräch'}<ArrowRight size={19}/></span>
            {log?.best!==undefined&&<small>Bestwert {log.best}/3{log.unaided!==undefined?' · ohne Transkript '+log.unaided+'/3':''}</small>}
          </div>
        </a>
      })}
    </div>
  </main>
}

type Update=(action:RadioAction)=>void
type QuestionsProps={index:number;show:(n:number)=>void;b:Broadcast;log:RadioLog;act:Update;player:RadioControls;write:()=>void}

function Questions({index,show,b,log,act,player,write}:QuestionsProps){
  const {checked,choices}=log
  const q=b.questions[index]
  const selected=choices[index]
  const correct=selected===q.correct
  const goal=useRef<HTMLHeadingElement>(null)
  const done=completeChoices(choices)
  const focus=()=>requestAnimationFrame(()=>goal.current?.focus())
  function change(n:number){
    show(n)
    focus()
  }
  function finish(){
    player.stop()
    act({type:'check'})
    const missed=b.questions.findIndex((q,i)=>q.correct!==choices[i])
    change(Math.max(0,missed))
  }
  function retry(){
    player.reset()
    act({type:'retry'})
    change(0)
  }
  return <div className="stack radio-quiz">
    <div className="row wrap between">
      <h2 ref={goal} tabIndex={-1}>{checked?scoreRadio(b,log)+' von 3 richtig':'Hörverstehen'}</h2>
      <small>{log.withText?'Mit Transkript':'Ohne Transkript'}</small>
    </div>
    <div className="radio-stages" role="group" aria-label="Frage auswählen">
      {['Überblick','Detail','Haltung'].map((name,i)=>{
        const mark=choices[i]<0?'offen':!checked?'beantwortet':choices[i]===b.questions[i].correct?'richtig':'falsch'
        return <button key={i} onClick={()=>show(i)} aria-pressed={i===index} aria-label={name+' · '+mark}>
          <span>{name}</span>
          {mark==='falsch'?<X size={15}/>:mark!=='offen'?<Check size={15}/>:null}
        </button>
      })}
    </div>
    <section key={index} className="stack radio-task">
      <h3 id="radio-question">{q.prompt}</h3>
      {!checked?<fieldset aria-labelledby="radio-question">
        {q.options.map((text,i)=><label key={text} className={selected===i?'picked':''}>
          <input type="radio" name="choice" value={i} checked={selected===i}
            onChange={()=>act({type:'choose',question:index,choice:i})}/>
          <span>{text}</span>
        </label>)}
      </fieldset>:<>
        <div className={'radio-result stack '+(correct?'correct':'wrong')}>
          <strong className="row">{correct?<Check/>:<X/>}{correct?'Richtig':'Noch einmal hinhören'}</strong>
          {!correct&&<p>Du hast gewählt<br/>{q.options[selected]}</p>}
          <p>{!correct&&<>Richtig ist<br/></>}<b>{q.options[q.correct]}</b></p>
          <p>{q.why}</p>
          <Clip player={player} index={q.turn} label="Beleg"/>
          <details>
            <summary>Text zum Beleg</summary>
            <p><b>{b.speakers[q.turn%2]}</b></p><p>{b.turns[q.turn]}</p>
          </details>
        </div>
      </>}
    </section>
    {!checked?<div className="row between wrap">
      <small>{choices.filter(n=>n>=0).length} von 3 beantwortet</small>
      {done?<button className="primary" onClick={finish}>Antworten prüfen<Check/></button>:
        <button className="primary" onClick={()=>change([1,2].map(n=>(index+n)%3).find(n=>choices[n]===-1)??(index+1)%3)}
          disabled={selected<0}>Weiter<ArrowRight/></button>}
    </div>:<>
      <div className="row wrap between">
        <button className="text-button" onClick={retry}><RotateCcw/>Erneut üben</button>
        {index<2?<button className="secondary" onClick={()=>change(index+1)}>Nächster Beleg<ArrowRight/></button>:null}
      </div>
      <button className="primary" onClick={write}>Deine Meinung schreiben<ArrowRight/></button>
      <CourseNext/>
      <small>Pro Gespräch zählt täglich ein Versuch für dein Tagesziel. Deinen Bestwert kannst du jederzeit verbessern. Notizen und Antwort bleiben beim Üben erhalten.</small>
    </>}
  </div>
}

function Opinion({b,log,act,next}:{b:Broadcast;log:RadioLog;act:Update;next:string}){
  const editor=useRef<HTMLTextAreaElement>(null)
  const words=radioWords(log.reply)
  const change=(text:string)=>act({type:'reply',text})
  return <section className="stack radio-write">
    <h2>Deine Meinung</h2>
    <p id="radio-task">{b.task}</p>
    <label>Dein Beitrag
      <textarea rows={5} ref={editor} value={log.reply} maxLength={replyLimit} lang="de" aria-describedby="radio-task radio-count"
        onChange={event=>change(event.target.value)} placeholder="Ich würde …, weil …"/>
    </label>
    <div className="row wrap between">
      <GermanKeys editor={editor} change={change}/>
      <small id="radio-count">{words} Wörter · Ziel 25 bis 50</small>
    </div>
    {!log.checked?<small>Für den Beispieltext schließe zuerst den neuen Versuch ab.</small>:words>=25?<details>
      <summary>Mit Beispiel vergleichen</summary>
      <p>{b.model}</p>
      <p className="soft">Hast du eine klare Position bezogen und eine konkrete Folge genannt? Lies deine Antwort laut vor und versuche es dann ohne Text.</p>
    </details>:<small>Ab 25 Wörtern kannst du ein Beispiel zum Vergleich öffnen.</small>}
    {localTutor&&log.checked&&<a className="secondary" href={'#tutor/conversation/radio/'+b.id}>
      <MessagesSquare/>Beitrag mit KI besprechen
    </a>}
    <CourseNext><a className="primary" href={next}>Nächstes Gespräch<ArrowRight/></a></CourseNext>
  </section>
}

function Transcript({b,player:p,back}:{b:Broadcast;player:RadioControls;back:()=>void}){
  return <section className="stack radio-text">
    <h2>Transkript</h2>
    {b.turns.map((text,i)=><div key={i} className={p.active===i?'current':''}>
      <div className="row between wrap">
        <strong>{b.speakers[i%2]}</strong>
        <Clip player={p} index={i} label={'Teil '+(i+1)}/>
      </div>
      <p>{text}</p>
      <OwnCapture draft={fromPassage(radioLesson(b).track,'radio/'+b.id,text)}
        label={'Karte erstellen aus Teil '+(i+1)} onOpen={p.stop}/>
    </div>)}
    <button className="secondary" onClick={back}><ArrowLeft/>Zu den Fragen</button>
  </section>
}

type Section='quiz'|'text'|'opinion'
function Episode({b,scope}:{b:Broadcast;scope?:string}){
  const {set,state}=useStudy()
  const log=radioEntry(state,b.id)
  const player=useBroadcast(b,timing[b.id])
  const [page,go]=useState<Section>('quiz')
  const [preview,setPreview]=useState(()=>scope==='review'&&log.checked)
  const focusQuiz=useRef(false)
  // An imported opinion can be revised before taking the quiz on this device.
  const canWrite=!!log.day||!!log.reply.trim()||page==='opinion'
  const [index,setIndex]=useState(()=>Math.max(0,log.choices.findIndex(n=>n<0)))
  function show(n:number){
    if(n!==index)player.stopExcerpt()
    setIndex(n)
  }
  const section=useRef<HTMLDivElement>(null)
  const lesson=radioLesson(b)
  const filter=lesson.track===scope?scope:undefined
  const pool=broadcasts.filter(item=>!filter||radioLesson(item).track===filter)
  const next=pool[(pool.indexOf(b)+1)%pool.length]
  function act(action:RadioAction){
    const now=new Date()
    set(s=>updateRadio(s,b,log,action,now))
  }
  function change(to:Section){
    if(page!==to)player.stopExcerpt()
    if(to==='text')act({type:'text'})
    go(to)
    requestAnimationFrame(()=>{
      section.current?.focus({preventScroll:true})
      if((section.current?.getBoundingClientRect().top??0)<0)section.current?.scrollIntoView({block:'start'})
    })
  }
  // Another tab may have started a fresh attempt.
  useLayoutEffect(()=>{
    if(!log.checked&&page==='text'&&!log.withText)go('quiz')
  },[log.checked,log.withText,page])
  // A review link never resets answers on navigation. Wait for the retry
  // to actually start before uncovering the quiz, including across tabs.
  useLayoutEffect(()=>{
    if(preview&&log.checked)return
    if(preview)setPreview(false)
    if(focusQuiz.current){
      focusQuiz.current=false
      section.current?.querySelector('h2')?.focus()
    }
  },[preview,log.checked])
  return <main className="stack radio-studio">
    <div className="row wrap between">
      <a className="text-button" href={filter?'#radio/'+filter:'#radio'}><ChevronLeft/>Hörstudio</a>
      <small>{tracks[lesson.track].title} · {pool.indexOf(b)+1} von {pool.length}</small>
    </div>
    <div className="radio-columns">
      <div className="stack radio-left">
        <h1>{b.title}</h1>
        <p>{b.intro}</p>
        {player.player}
        <small>Zwei synthetische Stimmen. Die Wiederholung gilt für Ausschnitte bei Belegen und im Transkript.</small>
        <details className="panel radio-notes">
          <summary><span><NotebookPen size={18}/>Notizen {log.notes.trim()?'· gespeichert':''}</span></summary>
          <label>Deine Stichpunkte
            <textarea rows={4} maxLength={noteLimit} value={log.notes} onChange={e=>act({type:'notes',text:e.target.value})}
              placeholder="Wer möchte was erreichen? Was ändert sich?"/>
          </label>
          <small>Die Notizen bleiben in diesem Browser und in deiner Sicherung.</small>
        </details>
      </div>
      <section className="panel stack radio-right" aria-label="Aufgaben und Transkript">
        {preview&&log.checked?<div className="stack">
          <h2>Noch einmal ohne Transkript?</h2>
          <p>Hör dir das Gespräch an und beantworte die drei Fragen neu. Dein Bestwert, deine Notizen und dein eigener Beitrag bleiben erhalten.</p>
          <button className="primary" onClick={()=>{
            focusQuiz.current=true
            player.reset()
            act({type:'retry'})
          }}><RotateCcw/>Erneut üben</button>
          <button className="text-button" onClick={()=>{
            focusQuiz.current=true
            setPreview(false)
          }}>Letzte Auswertung ansehen</button>
        </div>:<>
        <div className="row wrap radio-menu">
          <button className="radio-small" aria-label={player.playing?'Audio pausieren':'Audio starten'}
            onClick={player.toggle}>{player.playing?<Pause size={17}/>:<Play size={17}/>}</button>
          <button aria-pressed={page==='quiz'} onClick={()=>change('quiz')}>{log.checked?'Auswertung':'Fragen'}</button>
          <button aria-pressed={page==='text'} onClick={()=>change('text')}>Transkript</button>
          {canWrite&&<button aria-pressed={page==='opinion'} onClick={()=>change('opinion')}>Antwort</button>}
        </div>
        <div ref={section} tabIndex={-1}>
          {page==='text'?<Transcript b={b} player={player} back={()=>change('quiz')}/>:
            page==='opinion'?<Opinion b={b} log={log} act={act}
              next={'#radio/'+next.id+(filter?'/'+filter:'')}/>:
              <Questions index={index} show={show} b={b} log={log} act={act} player={player} write={()=>change('opinion')}/>}
        </div>
        </>}
      </section>
    </div>
    <a className="text-button" href={'#drill/'+lesson.id+'/listening'}><Headphones/>Hörübung zur Lektion „{lesson.title}“</a>
  </main>
}

export default function Radio({start,scope}:{start?:string;scope?:string}){
  const b=radioById(start)
  return b?<Episode key={b.id} b={b} scope={scope}/>:<Catalog start={start}/>
}
