import { CourseNext } from './CourseNext'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, CircleCheck, Eye, Lightbulb, MessagesSquare, RotateCw, ScanText } from 'lucide-react'
import { tracks, trackKeys } from './content'
import { findGrammar, grammarNotes, type GrammarItem } from './content/grammar'
import { grammarTopics, topicKeys, type GrammarTopic } from './grammarIndex'
import { corrected, creditGrammar, grammarList, grammarStatus, independent, matchForm, spellingTip, steps, type Phase } from './grammarLogic'
import { type State } from './learning'
import { useStudy } from './store'
import { GermanKeys } from './GermanKeys'
import { Speaker } from './Media'
import { localTutor } from './ui'
import './grammar.css'

type Focus=State['focus']
const link=(id:string,focus:Focus)=>'#grammatik/'+id+'/'+focus
const menu=(focus:Focus)=>'#grammatik/'+focus

function Note({topic}:{topic:GrammarTopic}){
  const rule=grammarNotes[topic]
  return <div className="grammar-note stack">
    <strong className="row"><Lightbulb size={19}/>{grammarTopics[topic]}</strong>
    <p>{rule.tip}</p><p>{rule.example}</p>
  </div>
}

function Catalogue({focus}:{focus:Focus}){
  const {state,now}=useStudy()
  const time=now.getTime()
  const ordered=grammarList(state,time,focus)
  const next=ordered[0]
  const count=ordered.filter(d=>state.grammatik?.[d.id]).length
  const due=ordered.filter(d=>(state.grammatik?.[d.id]?.due??Infinity)<=time).length
  return <main className="grammar-map narrow stack">
    <div className="row between wrap"><h1>Fehlersuche</h1>
      <a className="text-button" href={'#practice/grammar'+(focus==='mix'?'':'/'+focus)}>Grammatik in Lektionen<ChevronRight/></a>
    </div>
    <p className="muted">Finde den Fehler, verbessere ihn und probiere die Regel in einem neuen Satz aus.</p>
    <nav className="tabs row wrap" aria-label="Lernpfad wählen">
      {(['mix',...trackKeys] as const).map(key=><a key={key} href={menu(key)} aria-current={key===focus?'page':undefined}>
        {key==='mix'?'Alle':tracks[key].title}
      </a>)}
    </nav>
    <section className="grammar-next row wrap">
      <div className="stack grow">
        <small>{count} von {ordered.length} geübt · {due} fällig</small>
        <h2>{findGrammar(next.id)!.title}</h2>
        <p>{grammarTopics[next.topic]} · {tracks[next.track].title}</p>
      </div>
      <a className="primary" href={link(next.id,focus)}>{due?'Jetzt wiederholen':count===ordered.length?'Früher üben':'Übung starten'}<ArrowRight/></a>
    </section>
    <section className="panel stack grammar-topics">
      <div><h2>Nach Regel üben</h2><p className="muted">Öffne ein Thema für die Kurzregel und alle Beispiele.</p></div>
      {topicKeys.map(topic=>{
        const group=ordered.filter(g=>g.topic===topic)
        const attempted=group.filter(g=>state.grammatik?.[g.id]).length
        const solved=group.filter(g=>state.grammatik?.[g.id]?.score===3).length
        const ready=group.filter(g=>(state.grammatik?.[g.id]?.due??Infinity)<=time).length
        return <details key={topic}>
          <summary>
            <span className="grow">{grammarTopics[topic]}<small>{attempted?attempted+' von '+group.length+' geübt · '+solved+' auf Anhieb':grammarNotes[topic].preview}</small></span>
            {!!ready&&<span className="badge">{ready} fällig</span>}
            <ChevronRight className="topic-arrow" size={20}/>
          </summary>
          <Note topic={topic}/>
          {group.map(g=><a key={g.id} className="row grammar-choice" href={link(g.id,focus)}>
            <span className="grow"><small>{tracks[g.track].title}</small><strong>{findGrammar(g.id)!.title}</strong></span>
            <small>{grammarStatus(state,g.id,time)}</small><ChevronRight size={17}/>
          </a>)}
        </details>
      })}
    </section>
  </main>
}

function Example({drill,apply=false,form}:{drill:GrammarItem;apply?:boolean;form:string}){
  // Audio always matches the printed sentence. For an accepted variant show
  // the recorded example separately instead of reading the wrong form aloud.
  const part=apply?drill.transfer.split('___'):[
    drill.parts.slice(0,drill.wrong).join(' ')+' ',
    ' '+drill.parts.slice(drill.wrong+1).join(' '),
  ]
  const canonical=apply?drill.answer[0]:drill.fix[0]
  const text=apply?drill.transfer.replace('___',canonical):corrected(drill)
  return <div className="grammar-example">
    <div className="row">
      <p className="grow">{part[0]}<mark>{form}</mark>{part[1]}</p>
      {canonical===form&&<Speaker text={text} file={'form-'+drill.id+(apply?'-new':'-fix')}/>}
    </div>
    {canonical!==form&&<div className="row">
      <small className="grow">Auch richtig · {text}</small>
      <Speaker text={text} file={'form-'+drill.id+(apply?'-new':'-fix')}/>
    </div>}
  </div>
}

const names:Record<Phase,string>={find:'Finden',correct:'Verbessern',apply:'Anwenden'}
type Stage=Phase|'explain'|'result'
const headings:Record<Stage,string>={
  find:'Wo steckt der Fehler?',correct:'Wie lautet die richtige Form?',explain:'Warum passt das?',
  apply:'Jetzt im neuen Satz',result:'Beide Sätze gelöst',
}

function GrammarExercise({drill:d,focus,advance}:{drill:GrammarItem;focus:Focus;advance?:()=>void}){
  const {state,set,now}=useStudy()
  const [phase,move]=useState<Stage>('find')
  const [mistakes,miss]=useState<number[]>([])
  const [text,change]=useState('')
  const [feedback,warn]=useState('')
  const [revealed,reveal]=useState(false)
  const [hint,showHint]=useState(false)
  const [help,mark]=useState<Phase[]>([])
  const [fixed,fix]=useState('')
  const [used,saveForm]=useState('')
  const editor=useRef<HTMLInputElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const finished=phase==='result'
  const detecting=phase==='find'
  const correcting=phase==='correct'
  const task=correcting?d.cue:d.task
  const options=correcting?d.fix:d.answer
  const score=independent(help)
  const current=phase==='explain'?1:finished?3:steps.indexOf(phase)
  const time=now.getTime()
  const more=grammarList(state,time,focus,score===3?undefined:d.topic,d.id)
  const next=more.find(g=>!state.grammatik?.[g.id]||state.grammatik[g.id].due<=time)
  const saved=state.grammatik?.[d.id]
  useEffect(()=>{
    if(phase==='find')return
    const title=heading.current
    if(!title)return
    const action=title.parentElement?.querySelector<HTMLElement>('.primary')
    if(action&&matchMedia('(max-width:820px)').matches){
      // Keep the question and its action above the fixed phone navigation.
      const fits=action.getBoundingClientRect().bottom-title.getBoundingClientRect().top<=innerHeight-120
      if(fits)action.scrollIntoView({block:'nearest'})
      else title.scrollIntoView({block:'start'})
    }
    const target=editor.current??title
    target.focus()
  },[phase])
  function assisted(){
    if(phase==='find'||phase==='correct'||phase==='apply')mark(prior=>prior.includes(phase)?prior:[...prior,phase])
  }
  function go(stage:Stage){
    move(stage)
    change('')
    warn('')
    reveal(false)
    showHint(false)
  }
  function choose(i:number){
    if(i===d.wrong){go('correct');return}
    if(!mistakes.includes(i))miss([...mistakes,i])
    assisted()
    warn('„'+d.parts[i]+'“ passt hier. Schau dir die übrigen Teile an.')
  }
  function submit(){
    if(!text.trim()||!(correcting||phase==='apply'))return
    const match=matchForm(text,options)
    if(!match){
      assisted()
      warn(spellingTip(text,options))
      editor.current?.select()
      return
    }
    if(correcting){
      fix(match)
      go('explain')
    }else{
      saveForm(match)
      const date=new Date()
      set(s=>creditGrammar(s,d.id,score,date))
      go('result')
    }
  }
  return <section className="panel stack grammar-task">
    <ol className="grammar-steps" aria-label="Schritte">
      {steps.map((key,i)=><li key={key} className={i<current?'complete':''} aria-current={i===current?'step':undefined}>
        <span>{i<current?<Check size={16}/>:i+1}</span>{names[key]}
      </li>)}
    </ol>
    <h2 tabIndex={-1} ref={heading}>{headings[phase]}</h2>
    {detecting&&<>
      <p>Wähle den fehlerhaften Satzteil. Behalte die Personen, die Bedeutung und die Wortwahl bei.</p>
      <div className="grammar-parts row wrap" role="group" aria-label="Satzteile">
        {d.parts.map((part,i)=><button type="button" className={mistakes.includes(i)?'fits':''} key={i} onClick={()=>choose(i)}>
          {mistakes.includes(i)&&<Check size={17} aria-label="Passt"/>}{part}
        </button>)}
      </div>
      {feedback&&<p role="status" className="soft">{feedback}</p>}
      <button className="text-button" onClick={()=>{assisted();go('correct')}}><Eye/>Fehler zeigen</button>
    </>}
    {(correcting||phase==='apply')&&<form className="stack" onSubmit={e=>{e.preventDefault();submit()}}>
      <div className="grammar-question" id="form-context">
        {correcting?<>{d.parts.map((part,i)=>i===d.wrong?<mark key={i}>{part}</mark>:<span key={i}> {part} </span>)}</>:
        <>{d.transfer.split('___')[0]}<span className="grammar-gap" role="img" aria-label="Lücke">…</span>{d.transfer.split('___')[1]}</>}
      </div>
      <div className="stack grammar-input">
        <p id="form-cue">{task}</p>
        {hint&&<div id="form-tip"><Note topic={d.topic}/></div>}
        {feedback&&<p id="form-error" role="alert" className="warning">{feedback}</p>}
        {revealed&&<p id="form-help" role="status" className="soft">Schreib die Lösung selbst ins Feld. <strong>{options[0]}</strong></p>}
        <label>{correcting?'Ersatz für „'+d.parts[d.wrong]+'“':'Deine Ergänzung'}
          <input type="text" ref={editor} value={text} maxLength={140} spellCheck={false} autoComplete="off" autoCapitalize="off"
            aria-describedby={'form-context form-cue'+(hint?' form-tip':'')+(feedback?' form-error':'')+(revealed?' form-help':'')} aria-invalid={!!feedback} onChange={event=>{change(event.target.value);warn('')}}/>
        </label>
        <GermanKeys editor={editor} change={value=>{change(value);warn('')}}/>
      </div>
      <div className="row wrap between">
        <button className="primary" type="submit" disabled={!text.trim()}>{correcting?'Korrektur prüfen':'Antwort prüfen'}<ArrowRight/></button>
        <button type="button" className="text-button" aria-expanded={hint} onClick={()=>{
          assisted();showHint(!hint);if(!hint)requestAnimationFrame(()=>document.getElementById('form-tip')?.scrollIntoView({block:'nearest'}))
        }}><Lightbulb/>{hint?'Tipp ausblenden':'Regel als Tipp'}</button>
        {!revealed&&<button type="button" className="text-button" onClick={()=>{
          assisted();reveal(true);warn('');requestAnimationFrame(()=>editor.current?.focus())
        }}><Eye/>Lösung zeigen</button>}
      </div>
    </form>}
    {phase==='explain'&&<>
      <Example drill={d} form={fixed}/>
      <div className="stack grammar-why">
        <strong className="row"><Lightbulb size={20}/>{grammarTopics[d.topic]}</strong>
        <p>{d.why}</p>
      </div>
      <button className="primary" onClick={()=>go('apply')}>Regel anwenden<ArrowRight/></button>
    </>}
    {finished&&<>
      <div className="row wrap between">
        <strong className="row"><CircleCheck size={20}/>{score} von 3 Schritten auf Anhieb</strong>
        {saved&&<small>Wiederholen am {new Date(saved.due).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})}</small>}
      </div>
      <Example drill={d} form={fixed}/>
      <Example drill={d} apply form={used}/>
      <p>{d.why}</p>
      {help.length>0&&<p className="soft">Übe besonders <strong>{help.map(k=>names[k]).join(' und ')}</strong>. Komm später zu dieser Aufgabe zurück.</p>}
      <div className="row wrap between">
        {advance?<button className="primary" onClick={advance}>Weiter<ArrowRight/></button>:
          <CourseNext>{next?<a className="primary" href={link(next.id,focus)}>{score===3?'Nächste Übung':'Gleiche Regel üben'}<ArrowRight/></a>:
          <a className="primary" href={menu(focus)}>Weitere Themen<ArrowRight/></a>}</CourseNext>}
        {!advance&&<button className="text-button" onClick={()=>{
          mark([]);miss([]);fix('');saveForm('');go('find')
          requestAnimationFrame(()=>heading.current?.focus())
        }}><RotateCw/>Noch einmal</button>}
      </div>
      <div className="soft stack grammar-own">
        <strong>Jetzt frei sprechen</strong>
        <p>Sag beide Sätze aus dem Gedächtnis. Bilde dann einen eigenen Satz zu „{d.title}“ mit derselben Konstruktion.</p>
        {localTutor&&<a className="text-button" href={'#tutor/conversation/grammatik/'+d.id+'/'+(advance?'plan':focus)}><MessagesSquare/>Mit dem KI-Tutor weiterüben</a>}
      </div>
    </>}
  </section>
}

export function PlannedGrammar({id,advance}:{id:string;advance:()=>void}){
  const drill=findGrammar(id)!
  return <><h2>{drill.title}</h2><GrammarExercise drill={drill} focus={drill.track} advance={advance}/></>
}

export default function Grammar({start,filter}:{start?:string;filter?:string}){
  const drill=findGrammar(start)
  const focus=trackKeys.find(k=>k===(drill?filter:start))??'mix'
  if(!drill)return <Catalogue focus={focus}/>
  return <main className="narrow stack">
    <div className="row wrap between">
      <a className="text-button" href={menu(focus)}><ChevronLeft/>Fehlersuche</a>
      <span className="badge"><ScanText/>{tracks[drill.track].title}</span>
    </div>
    <h1>{drill.title}</h1>
    <GrammarExercise drill={drill} focus={focus}/>
  </main>
}
