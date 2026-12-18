import { useEffect, useRef, useState } from 'react'
import { ArrowUp, BookMarked, Bookmark, MessagesSquare, Mic, Square, Trash2 } from 'lucide-react'
import { Notebook, useNotes, sameNote, type Note } from './Notebook'
import { findLesson, lessons, tracks } from './content'
import { sqlExercises } from './content/sql'
import { yamlTasks } from './content/yaml'
import { ReadReply } from './Media'
import { useStudy } from './store'
import { takeDialog } from './dialogBridge'
import { articles } from './content/reader'
import { readingPrompt } from './readerLogic'

const modes = {
  conversation: ['Freies Gespräch','Was hat dich diese Woche überrascht?', 'Ich möchte mich über meinen Alltag unterhalten. Stell mir eine Einstiegsfrage.'],
  role: ['Rollenspiel','Übe eine Situation mit mir. Ich übernehme die andere Rolle.', 'Lass uns ein Rollenspiel beginnen. Gib mir zuerst eine Rolle und sprich mich dann an.'],
  writing: ['Textkorrektur','Schick mir deinen Text für eine Korrektur mit konkreten Tipps.', 'Wie kann ich eine freundliche, aber bestimmte Beschwerde formulieren?'],
  code: ['Tech-Interview','Erkläre mir ein Problem, das du kürzlich im Code gelöst hast.', 'Stelle mir eine kurze Aufgabe für ein Code-Review und frage nach meiner Lösung.'],
  azure: ['AZ-400','Üben wir ein technisches Gespräch über DevOps?', 'Stelle mir eine realistische Frage zu einer CI/CD-Pipeline auf Deutsch.'],
}
type Mode = keyof typeof modes
type Turn = {role:'assistant'|'user';text:string;correction?:string;explanation?:string}
interface Recognition {
  lang:string; start():void; abort():void
  onresult:(e:{results:{transcript:string}[][]})=>void
  onerror:()=>void; onend:()=>void
}
type Voice = new () => Recognition
const browser = window as Window & {SpeechRecognition?:Voice;webkitSpeechRecognition?:Voice}
const RecognitionApi = browser.SpeechRecognition ?? browser.webkitSpeechRecognition

function Dictate({onText}:{onText:(text:string)=>void}){
  const mic = useRef<Recognition|null>(null)
  const [status,set]=useState('')
  useEffect(()=>()=>{mic.current?.abort()},[])
  if(!RecognitionApi)return null
  return <div className="row wrap"><button className="text-button" type="button" onClick={()=>{
    if(mic.current){mic.current.abort();return}
    const m=mic.current=new RecognitionApi()
    m.lang='de-DE'
    m.onresult=e=>onText(e.results[0][0].transcript)
    m.onend=()=>{mic.current=null;set(v=>v==='error'?v:'')}
    m.onerror=()=>set('error')
    set('on')
    try{m.start()}catch{mic.current=null;set('error')}
  }}><Mic/>{status==='on'?'Abbrechen': 'Diktieren'}</button>
    <small>{status==='error'?'Diktat nicht verfügbar. Bitte tippe deine Antwort.':status==='on'?'Ich höre zu …':'Beim Diktieren kann dein Browser Sprache online verarbeiten.'}</small></div>
}

function saved(id:string):Turn[]{
  try {
    const data=JSON.parse(sessionStorage.getItem(id)??'[]')
    return Array.isArray(data)?data:[]
  }catch{return []}
}
function Formatted({text}:{text:string}){
  return <>{text.split(/(```[\s\S]*?```|`[^`\n]+`|\*\*[^*\n]+\*\*)/).map((part,i)=>{
    if(part.startsWith('```'))return <pre key={i} tabIndex={0}><code>{part.slice(3,-3).replace(/^[\w#+.-]*\n/,'')}</code></pre>
    if(part.startsWith('`')&&part.endsWith('`'))return <code key={i}>{part.slice(1,-1)}</code>
    if(part.startsWith('**')&&part.endsWith('**'))return <strong key={i}>{part.slice(2,-2)}</strong>
    return part
  })}</>
}
export default function Tutor({lesson,mode,contextId}:{lesson?:string;mode?:string;contextId?:string}){
  const {notes,save:remember,forget,unavailable}=useNotes()
  const [notebook,openBook]=useState<Note|boolean>(false)
  const {state}=useStudy()
  const topic=findLesson(lesson||'')
  const type:Mode=mode && Object.hasOwn(modes,mode)?mode as Mode:'conversation'
  const task=type==='code'?sqlExercises.find(x=>x.id===contextId&&x.lesson===topic?.id):undefined
  const yaml=type==='azure'?yamlTasks.find(x=>x.id===contextId&&x.lesson===topic?.id):undefined
  const draft=yaml?state.yaml?.[yaml.id]:undefined
  const yamlQuestion=yaml?[
    'Ich übe Azure Pipelines auf Deutsch. Stelle mir zuerst eine Rückfrage zur Konfiguration. Gib mir einen Hinweis, ohne die Lösung vorwegzunehmen. Korrigiere auch mein Deutsch.',
    yaml.mission, draft?.source??yaml.starter,
    draft?.comment?.trim()?'Mein Kommentar: '+draft.comment:'',
  ].filter(Boolean).join('\n\n'):undefined
  const dialog=type==='role'&&topic&&(contextId==='dialog-0'||contextId==='dialog-1')
  const article=lesson==='lesen'&&(type==='conversation'||type==='writing')?articles.find(a=>a.id===contextId):undefined
  const summary=type==='writing'&&article?state.reader?.[article.id]?.draft:undefined
  const id='sprachwerk.chat.'+type+'.'+(topic?.id??'free')+(article?'.reader.'+article.id:task?'.sql.'+task.id:yaml?'.yaml.'+yaml.id:dialog?'.'+contextId:'')
  const sqlQuestion=task?['Ich übe SQL auf Deutsch. Stelle mir zuerst eine Rückfrage zu meiner Abfrage. Bitte gib mir einen Hinweis, ohne die Lösung vorwegzunehmen.',task.goal,task.schema,state.sql?.[task.id]?.query??task.starter].join('\n\n'):undefined
  const [history,save]=useState<Turn[]>(()=>saved(id))
  const [text,change]=useState(()=>dialog?takeDialog(topic!.id):'')
  const [handoff,labelDraft]=useState(Boolean(dialog&&text))
  const [pending,wait]=useState('')
  const [error,warn]=useState('')
  const controller=useRef<AbortController|null>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  const log=useRef<HTMLDivElement>(null)
  useEffect(()=>()=>controller.current?.abort(),[])
  useEffect(()=>{
    try{sessionStorage.setItem(id,JSON.stringify(history))}catch{/* In-memory fallback */}
    if(log.current)log.current.scrollTop=log.current.scrollHeight
  },[history,id,pending,notebook])
  const selection=article?'lesen/'+article.id:topic?.id??''
  function choose(m:string,l:string){
    if(text.trim()&&!confirm('Die ungesendete Nachricht verwerfen und das Gespräch wechseln?'))return
    const target=l.startsWith('lesen/')&&m!=='conversation'&&m!=='writing'?'':l
    location.hash='tutor/'+m+'/'+target
  }
  function original(i:number){
    const value=history[i-1].text
    if(!article||type!=='writing')return value
    const marker='\n\nMeine Kurzfassung\n'
    const at=value.indexOf(marker)
    return at>=0?value.slice(at+marker.length).trim()||value:value
  }
  const writingDraft=type==='writing'&&topic&&state.drafts[topic.id]?.trim()?state.drafts[topic.id]:undefined
  function insert(value:string){
    if(text.trim()&&text!==value&&!confirm('Deine ungesendete Nachricht ersetzen?'))return
    change(value)
    editor.current?.focus()
  }
  async function submit(draft:string){
    const value=draft.trim()
    if(!value||pending)return
    const user:Turn={role:'user',text:value}
    const context=[...history.slice(-20),user].map(t=>({role:t.role,text:t.text.slice(0,9000)}))
    while(JSON.stringify(context).length>30000 && context.length>1)context.splice(0,2)
    const abort=controller.current=new AbortController()
    warn(''); wait(value);change('')
    try{
      const response=await fetch('./api/tutor',{method:'POST',headers:{'Content-Type':'application/json','X-Sprachwerk':'1'},
        signal:abort.signal,body:JSON.stringify({mode:type,lesson:topic?.id,messages:context})})
      if(!response.ok)throw Error(response.status.toString())
      const {reply,correction,explanation}=await response.json()
      labelDraft(false)
      save(old=>[...old,user,{role:'assistant',text:reply,correction,explanation}].slice(-60) as Turn[])
    }catch(e){
      change(value)
      if(!abort.signal.aborted)warn((e as Error).message==='429'?'Ein Auftrag läuft noch. Bitte versuche es gleich erneut.':
        'Keine Antwort von Codex. Prüfe deine Internetverbindung, „codex login status“ und dein Nutzungslimit. Deine Nachricht steht unten bereit.')
    }finally{wait('');requestAnimationFrame(()=>editor.current?.focus())}
  }
  return <main className="narrow stack chat">
    <div className="row between"><h1>Gespräch mit KI</h1><span className="badge"><MessagesSquare/>Codex · lokal</span></div>
    <p className="muted">Nur auf diesem PC verfügbar. Beim Senden gehen die letzten zehn Gesprächsrunden, deine Nachricht und die gewählte Lektion an OpenAI. Es gilt dein Codex-Limit. Teile keine Geheimnisse oder privaten Daten.</p>
    {unavailable&&<p role="alert" className="warning">Das Korrekturheft konnte nicht gelesen oder gespeichert werden.</p>}
    {notebook?<Notebook notes={notes} start={notebook===true?undefined:notebook} forget={forget} close={()=>openBook(false)}/>:<div className="panel stack">
      <div className="row chat-filters">
        <label>Modus<select value={type} disabled={!!pending} onChange={e=>choose(e.target.value,selection)}>
          {Object.entries(modes).map(([m,[label]])=><option key={m} value={m}>{label}</option>)}
        </select></label>
        <label>Lektion<select value={selection} disabled={!!pending} onChange={e=>choose(type,e.target.value)}>
          {article&&<option value={selection}>Lesestudio · {article.title}</option>}
          <option value="">Ohne Lektion</option>{lessons.map(l=><option key={l.id} value={l.id}>{tracks[l.track].title} · {l.title}</option>)}
        </select></label>
        <button className="icon" title="Verlauf dieses Gesprächs löschen" aria-label="Gespräch löschen" disabled={!!pending||!history.length} onClick={()=>{
          if(confirm('Diesen Gesprächsverlauf im aktuellen Tab löschen?'))save([])
        }}><Trash2/></button>
      </div>
      <div className="conversation stack" ref={log} role="log" aria-label="Gespräch">
        {!history.length && <div className="bubble">{modes[type][1]}</div>}
        {history.map((turn,i)=><div key={i} className={'bubble '+turn.role}>
          <div className="prewrap"><Formatted text={turn.text}/></div>
          {turn.role==='assistant' && <>
            {(turn.correction||turn.explanation)&& <div className="correction">
              {turn.correction && <div className="prewrap"><Formatted text={turn.correction}/></div>}
              {turn.explanation && <div><Formatted text={turn.explanation}/></div>}
              {turn.correction&&history[i-1]&&
                (notes.some(note=>sameNote(note,{original:original(i),correction:turn.correction!}))?
                <button className="text-button" onClick={()=>openBook({original:original(i),correction:turn.correction!,explanation:turn.explanation||''})}><BookMarked/>Im Korrekturheft</button>:
                <button className="text-button" onClick={()=>remember({original:original(i),correction:turn.correction!,explanation:turn.explanation||''})}>
                  <Bookmark/>Original und Korrektur lokal merken
                </button>)}
            </div>}
            <ReadReply text={turn.text}/>
          </>}
        </div>)}
        {pending&&<><div className="bubble user">{pending}</div><div className="muted">Codex antwortet …</div></>}
      </div>
      {article&&!pending?<div className="row wrap">
        <button className="secondary" onClick={()=>insert(readingPrompt(article,summary))}>
          {summary?.trim()?'Text und Kurzfassung einsetzen':'Lesetext einsetzen'}
        </button>
        <small>„{article.title}“ · Prüfe den Entwurf vor dem Senden.</small>
      </div>:yamlQuestion&&!pending?<div className="row wrap">
        <button className="secondary" onClick={()=>insert(yamlQuestion)}>YAML-Frage einsetzen</button>
        <small>Aufgabe und YAML{draft?.comment?.trim()?' mit deinem Kommentar':''}. Entferne private Daten vor dem Senden.</small>
      </div>:sqlQuestion&&!pending?<div className="row wrap">
        <button className="secondary" onClick={()=>insert(sqlQuestion)}>SQL-Frage einsetzen</button>
        <small>Aufgabe, Schema und deine Abfrage</small>
      </div>:handoff&&text&&!pending?<small>Entwurf aus dem Dialogtraining. Prüfe deinen Text vor dem Senden.</small>:(!history.length||writingDraft)&&!pending&&<div className="row wrap">
        {!history.length&&<button className="secondary" onClick={()=>insert(modes[type][2])}>Vorschlag einsetzen</button>}
        {topic && <button className="secondary" onClick={()=>insert(writingDraft??(type==='writing'?topic.writing.task:topic.speaking.task+' Bitte spiele mein Gegenüber.'))}>{writingDraft?'Entwurf einsetzen':'Aufgabe einsetzen'}</button>}
      </div>}
      {error && <p role="alert" className="warning">{error}</p>}
      <form className="row chat-input" onSubmit={e=>{e.preventDefault();submit(text)}}>
        <textarea maxLength={8000} placeholder="Schreib auf Deutsch …" aria-label="Deine Nachricht" rows={3}
          disabled={!!pending} value={text} ref={editor} onChange={e=>change(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();submit(text)}}}/>
        {pending?<button className="secondary" type="button" onClick={()=>controller.current?.abort()} aria-label="Antwort abbrechen"><Square/></button>:
          <button className="primary" type="submit" disabled={!text.trim()} aria-label="Senden"><ArrowUp/></button>}
      </form>
      {!pending&&<Dictate onText={v=>change(t=>(t+' '+v).trim().slice(0,8000))}/>}
      <div className="row between wrap">
        <small>Der Verlauf bleibt in diesem Tab. KI-Antworten können Fehler enthalten.</small>
        <button disabled={!!pending} className="text-button" onClick={()=>openBook(true)}><BookMarked/>Korrekturheft ({notes.length})</button>
      </div>
    </div>}
    {article?<a className="text-button" href={'#lesen/'+article.id}>Zurück zum Lesestudio</a>:
      yaml?<a className="text-button" href={'#yaml/'+yaml.id}>Zurück zur YAML-Werkstatt</a>:
      dialog?<a className="text-button" href={'#dialog/'+topic!.id}>Zurück zum Dialogtraining</a>:
      task?<a className="text-button" href={'#sql/'+task.id}>Zurück ins SQL-Labor</a>:
      topic&&<a className="text-button" href={'#lesson/'+topic.id+'/'+(type==='role'?'speaking':type==='writing'?'writing':type==='conversation'?'reading':'lab')}>Zurück zur Lektion</a>}
  </main>
}
