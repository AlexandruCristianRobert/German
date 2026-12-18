import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, BookMarked, Check, ChevronLeft, Clock3, Trash2 } from 'lucide-react'
import { ReadReply } from './TutorVoice'
import { nextReview, type Rating } from './learning'
import { ChangeDetails } from './ChangeView'
import { useStudy } from './store'
import { GermanKeys } from './GermanKeys'
import { notebookGap, sameWording } from './notebookGap'
import { sameNote, useNotes, type Note } from './notebookStore'
import { readyNotes } from './notebookQueue'
import './change.css'
import './notebook.css'

const when=(ms:number)=>new Date(ms).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})+' Uhr'
const ratings=[['again','Noch unsicher'],['good','Sicher'],['easy','Sehr sicher']] as const

export function NotePractice(){
  const {notes,unavailable,forget,rate}=useNotes()
  return <main className="narrow stack chat">
    {unavailable&&<p role="alert" className="warning">Das Korrekturheft konnte nicht gelesen oder gespeichert werden.</p>}
    <Notebook notes={notes} forget={forget} rate={rate} close={()=>{location.hash='tutor'}} standalone/>
  </main>
}

type BookProps=Pick<ReturnType<typeof useNotes>,'notes'|'rate'|'forget'>&{
  close:()=>void
  standalone?:boolean
  start?:Note
}

export function Notebook({notes,forget,rate,close,start,standalone}:BookProps){
  const {now}=useStudy()
  const queue=useMemo(()=>readyNotes(notes,now.getTime()),[notes,now])
  const [selection,select]=useState<Note|undefined>(start??queue[0]??notes[0])
  const [dirty,setDirty]=useState(false)
  const selected=notes.find(n=>selection&&sameNote(n,selection))
  const removed=!!selection&&!selected&&dirty
  const current=selected??(removed?selection:queue[0]??notes[0])
  const position=current?queue.indexOf(current):-1
  const suggested=queue[position+1]??(position>0?queue[0]:undefined)
  const [round,restart]=useState(0)
  const [busy,wait]=useState(false)
  const heading=useRef<HTMLHeadingElement>(null)
  const Title=standalone?'h1':'h2'
  useEffect(()=>{
    heading.current?.focus()
  },[])
  useEffect(()=>{select(current)},[current])
  useEffect(()=>{
    if(!dirty)return
    function confirmExit(event:BeforeUnloadEvent){event.preventDefault();event.returnValue=true}
    window.addEventListener('beforeunload',confirmExit)
    return ()=>window.removeEventListener('beforeunload',confirmExit)
  },[dirty])
  function mayLeave(){
    return !busy&&(!dirty||confirm('Deinen Übungstext verwerfen?'))
  }
  function choose(note:Note|undefined){
    if(!mayLeave())return
    setDirty(false)
    select(note)
    restart(r=>r+1)
  }

  return <section className="panel stack notebook" onKeyDown={e=>{
    if(e.repeat&&e.key==='Enter'&&e.target instanceof HTMLButtonElement)e.preventDefault()
  }}>
    {standalone&&<a className="text-button" href="#home" onClick={e=>{if(!mayLeave())e.preventDefault()}}><ChevronLeft/>Heute</a>}
    <div className="row between wrap">
      <Title className="row" tabIndex={-1} ref={heading}><BookMarked/>Korrekturheft</Title>
      <button className="text-button" disabled={busy} onClick={()=>{if(mayLeave())close()}}>Zum Gespräch</button>
    </div>
    {!current?<p>Merke dir eine Korrektur aus dem Gespräch, um sie später hier zu üben.</p>:<>
      {removed?<div className="warning stack" role="alert">
        <p>Dieser Eintrag ist nicht mehr verfügbar. Kopiere bei Bedarf deinen Text, bevor du weitergehst.</p>
        <button className="secondary" onClick={()=>choose(queue[0]??notes[0])}>Übung schließen</button>
      </div>:<div className="row between wrap notebook-summary">
        <strong>{notes.indexOf(current)+1} von {notes.length}</strong>
        <span className="badge">{queue.length?queue.length+' zu üben':'Alles wiederholt'}</span>
        {notes.length>1&&<select aria-label="Eintrag auswählen" disabled={busy}
          value={notes.indexOf(current)} onChange={e=>choose(notes[Number(e.target.value)])}>
          {notes.map((n,i)=><option value={i} key={i}>{i+1} · {!n.review?'Neu':n.review.due<=now.getTime()?'Fällig':'Geplant'} · {n.original.slice(0,65)}{n.original.length>65?'…':''}</option>)}
        </select>}
      </div>}
      <Entry key={JSON.stringify([current.original,current.correction,round])} item={current}
        standalone={standalone} rate={rate} busy={busy} wait={wait} setDirty={setDirty} removed={removed}
        forget={async()=>{
          if(busy||!confirm('Diesen Eintrag aus dem Korrekturheft löschen?'))return
          wait(true)
          try{if(await forget(current)==='saved')setDirty(false)}finally{wait(false)}
          heading.current?.focus()
        }}
        suggested={!!suggested}
        next={suggested||notes.length>1?()=>choose(suggested??notes[(notes.indexOf(current)+1)%notes.length]):undefined}
        retry={()=>choose(current)}
      />
    </>}
    <small>Das Heft bleibt in diesem Browser, auch wenn du ein Gespräch löschst. Die Sicherung enthält keine Einträge aus dem Heft. Deine Übungstexte werden weder gespeichert noch gesendet.</small>
  </section>
}

type EntryProps=Pick<BookProps,'rate'|'standalone'> & {
  item:Note
  forget:()=>void
  busy:boolean
  wait:(value:boolean)=>void
  setDirty:(value:boolean)=>void
  removed:boolean
  suggested:boolean
  next?():void
  retry:()=>void
}

function Entry({item,forget,rate,busy,wait,setDirty,removed,suggested,next,retry,standalone}:EntryProps){
  const Heading=standalone?'h2':'h3'
  // Keep the schedule the learner saw. Another tab may review the same
  // correction while this attempt is in progress.
  const [snapshot]=useState(item)
  const [draft,edit]=useState('')
  const [word,type]=useState('')
  const [cloze,toggle]=useState(false)
  const [open,show]=useState(false)
  const [result,report]=useState<'saved'|'stale'|'error'>()
  const {now}=useStudy()
  const gap=useMemo(()=>notebookGap(snapshot.original,snapshot.correction),[snapshot])
  const exercise=cloze&&gap
  const response=exercise?word:draft
  const change=exercise?type:edit
  const answer=exercise?gap.before+word.trim()+gap.after:draft
  const same=exercise?sameWording(word,gap.answer):sameWording(draft,item.correction)
  const editor=useRef<HTMLTextAreaElement>(null)
  const prompt=useRef<HTMLDivElement>(null)
  const feedback=useRef<HTMLHeadingElement>(null)
  const rated=useRef<HTMLDivElement>(null)
  const changed=snapshot.review?.due!==item.review?.due||snapshot.review?.level!==item.review?.level||
    snapshot.review?.day!==item.review?.day
  const stale=result==='stale'||(!result&&!busy&&changed)
  const scheduled=item.review&&item.review.due>now.getTime()
  useEffect(()=>{
    if(document.activeElement===document.body)prompt.current?.focus()
  },[])
  useEffect(()=>{if(open)feedback.current?.focus()},[open])
  useEffect(()=>{if(result)rated.current?.focus()},[result])
  useEffect(()=>{
    if(!removed)setDirty(!open&&!!(draft.trim()||word.trim()))
  },[draft,word,open,setDirty,removed])

  async function schedule(rating:Rating){
    if(busy||!open||stale||result==='saved')return
    wait(true)
    const outcome=await rate(snapshot,rating)
    report(outcome)
    wait(false)
  }

  return <>
    {!removed&&<div className="row between wrap notebook-actions" tabIndex={-1} ref={prompt}>
      <small className="row"><Clock3 size={17}/>{!item.review?'Neu':scheduled?'Wieder am '+when(item.review.due):'Jetzt fällig'}</small>
      <button className="text-button" disabled={busy} onClick={forget}><Trash2/>Eintrag löschen</button>
    </div>}
    <div className="soft notebook-original">
      <small>Deine ursprüngliche Nachricht</small>
      <div className="prewrap">{item.original}</div>
    </div>
    {gap&&!open&&<div className="notebook-modes" role="group" aria-label="Übungsform">
      <button aria-pressed={!cloze} onClick={()=>toggle(false)}>Neu formulieren</button>
      <button aria-pressed={cloze} onClick={()=>toggle(true)}>Lückentext</button>
    </div>}
    {exercise&&<p className="notebook-gap prewrap" id="notebook-gap">{gap.before}<span>Lücke</span>{gap.after}</p>}
    <label className="notebook-answer">{exercise?'Was passt in die Lücke?':'Wie würdest du es jetzt sagen?'}
      <textarea lang="de" ref={editor} value={response} readOnly={open}
        aria-describedby={exercise?'notebook-gap':undefined}
        onChange={event=>change(event.target.value)} rows={exercise?2:4} maxLength={exercise?150:9000}
        onKeyDown={e=>{
          if(!removed&&!open&&e.key==='Enter'&&!e.nativeEvent.isComposing&&(exercise||e.ctrlKey||e.metaKey)){
            e.preventDefault()
            if(!e.repeat&&response.trim())show(true)
          }
        }}/>
    </label>
    {removed?null:!open?<div className="row wrap between">
      <GermanKeys editor={editor} change={change}/>
      <button className="primary" disabled={!response.trim()} onClick={()=>show(true)}>Vergleichen</button>
    </div>:<>
      <div className="feedback stack notebook-feedback">
        <Heading ref={feedback} tabIndex={-1}>{same?'Wie im Vorschlag!':'Vorschlag aus dem Gespräch'}</Heading>
        <p className="prewrap">{exercise?<>{gap.before}<mark>{gap.answer}</mark>{gap.after}</>:item.correction}</p>
        {item.explanation&&<p>{item.explanation}</p>}
        {!same&&<ChangeDetails title="Deine neue Antwort vergleichen" before={answer} after={item.correction}/>}
        {item.original!==item.correction&&<ChangeDetails title="Änderungen am Original" before={item.original} after={item.correction}/>}
        <div className="row wrap between"><ReadReply text={item.correction}/>
          <small>Auch andere Formulierungen können richtig sein.</small>
        </div>
      </div>
      {result==='saved'&&item.review?<div ref={rated} tabIndex={-1} className="feedback good" role="status">
        <Heading className="row"><Check/>Wiederholung geplant</Heading>
        <p>Der Eintrag kommt am {when(item.review.due)} wieder.</p>
      </div>:stale?<p className="warning" role="alert">Dieser Eintrag wurde inzwischen in einem anderen Tab geübt. Der neuere Termin bleibt erhalten.</p>:<>
        <Heading>Wie sicher warst du?</Heading>
        <small>Bewerte dich selbst. Jeder Eintrag zählt höchstens einmal am Tag für dein Tagesziel.</small>
        <div className="notebook-ratings">
          {ratings.map(([value,label])=>{
            const upcoming=nextReview(snapshot.review,value,now.getTime())
            const days=Math.round((upcoming.due-now.getTime())/86400000)
            return <button className="secondary" key={value} disabled={busy} onClick={()=>schedule(value)}>
              {label}<small>{upcoming===snapshot.review?'Termin bleibt':days===0?'in 10 Minuten':days===1?'in einem Tag':'in '+days+' Tagen'}</small>
            </button>
          })}
        </div>
        {result==='error'&&<div ref={rated} tabIndex={-1} role="alert" className="warning">Termin nicht gespeichert. Bitte versuche es erneut.</div>}
      </>}
    </>}
    {!removed&&(next||open)&&<div className="row wrap between">
      {open&&<button className="text-button" disabled={busy} onClick={retry}>Noch einmal üben</button>}
      {next&&<button className={result==='saved'?'primary':'text-button'} disabled={busy} onClick={next}>
        {open&&!result?'Ohne Bewertung weiter':suggested?'Nächste Übung':'Nächster Eintrag'}<ArrowRight/>
      </button>}
    </div>}
  </>
}
