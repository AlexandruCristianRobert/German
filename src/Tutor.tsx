import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, BookMarked, Bookmark, MessagesSquare, Square, Trash2 } from 'lucide-react'
import {MissionBrief, MissionLink, MissionPicker, RequestFeedback, AssessmentPanel} from './MissionPanel'
import {missions,findMission} from './missions'
import {conversation,isDebrief,readConversation,type Turn} from './conversation'
import type {Debrief} from './missionTypes'
import { Notebook, NotePractice } from './Notebook'
import { useNotes, sameNote, type Note } from './notebookStore'
import { readyNotes } from './notebookQueue'
import { useChatDraft } from './useChatDraft'
import { noteOriginal } from './noteOriginal'
import { findLesson, lessons, tracks, trackKeys } from './content'
import { radioById } from './content/radio'
import { radioPrompt } from './radioPractice'
import { jsTasks } from './content/javascript'
import { jsLessons } from './jsTypes'
import { draftFor as jsDraft, jsPrompt } from './jsPractice'
import { gitTasks } from './content/git'
import { gitLessons } from './gitTypes'
import { gitPrompt } from './gitPractice'
import { draftFor as incidentDraft } from './incidentLogic'
import { incidentOriginal, incidentPrompt, tutorIncident } from './incidentPrompt'
import { sqlExercises } from './content/sql'
import { yamlTasks } from './content/yaml'
import { ReadReply, stopTutorVoice } from './TutorVoice'
import { TutorMic } from './TutorMic'
import './tutor.css'
import { useStudy } from './store'
import { findTalk } from './content/talks'
import { takeTalk, talkMarker, talkOriginal } from './talkBridge'
import { takeDialog } from './dialogBridge'
import { articles } from './content/reader'
import { findGrammar } from './content/grammar'
import { tutorExercise } from './grammarLogic'
import { readingPrompt } from './readerLogic'

const modes = {
  conversation: ['Freies Gespräch','Was hat dich diese Woche überrascht?', 'Ich möchte mich über meinen Alltag unterhalten. Stell mir eine Einstiegsfrage.'],
  mission: ['Gesprächstraining','',''],
  role: ['Rollenspiel','Übe eine Situation mit mir. Ich übernehme die andere Rolle.', 'Lass uns ein Rollenspiel beginnen. Gib mir zuerst eine Rolle und sprich mich dann an.'],
  writing: ['Textkorrektur','Schick mir deinen Text für eine Korrektur mit konkreten Tipps.', 'Wie kann ich eine freundliche, aber bestimmte Beschwerde formulieren?'],
  code: ['Tech-Interview','Erkläre mir ein Problem, das du kürzlich im Code gelöst hast.', 'Stelle mir eine kurze Aufgabe für ein Code-Review und frage nach meiner Lösung.'],
  azure: ['AZ-400','Üben wir ein technisches Gespräch über DevOps?', 'Stelle mir eine realistische Frage zu einer CI/CD-Pipeline auf Deutsch.'],
}
type Mode = keyof typeof modes

function saved(id:string):Turn[]{
  try {
    return readConversation(sessionStorage.getItem(id)??'[]')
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
type TutorProps={lesson?:string;mode?:string;contextId?:string;from?:string}
type IncidentChat={id:string;title:string;question?:string}

export default function Tutor(props:TutorProps){
  if(props.mode==='heft')return <NotePractice/>
  if(!props.contextId?.startsWith('einsatz-'))return <Chat {...props}/>
  return <IncidentTutor {...props}/>
}

function IncidentTutor(props:TutorProps){
  const {state}=useStudy()
  const task=tutorIncident(props.mode,props.lesson,props.contextId)
  const question=task&&incidentPrompt(task,incidentDraft(state,task))
  // Keep the composer alive if another tab resets this case mid-conversation.
  const [started,activate]=useState(!!question)
  useEffect(()=>{if(question)activate(true)},[question])
  // A stale or mismatched deep link must never open the lesson's other chat.
  if(!task||(!question&&!started))return <main className="narrow stack">
    <h1>Störungsanalyse</h1>
    <p>{task?'Halte zuerst deine Beobachtung und deine Vermutung fest. Sobald die neue Meldung vorliegt, kannst du den Fall hier besprechen.':
      'Dieser Fall passt nicht zur gewählten Lektion. Öffne den KI-Tutor direkt aus der Störungsanalyse.'}</p>
    <a className="text-button" href={task?'#einsatz/'+task.id:'#einsatz'}>Zurück zur Störungsanalyse</a>
  </main>
  return <Chat {...props} incident={{id:task.id,title:task.title,question}}/>
}

function Chat({lesson,mode,contextId,from,incident}:TutorProps&{incident?:IncidentChat}){
  const {notes,save:remember,forget,rate,unavailable}=useNotes()
  const [notebook,openBook]=useState<Note|boolean>(false)
  const {state,now}=useStudy()
  const ready=useMemo(()=>readyNotes(notes,now.getTime()).length,[notes,now])
  const type:Mode=mode && Object.hasOwn(modes,mode)?mode as Mode:'conversation'
  const [defaultMission]=useState(()=>missions.find(m=>m.track===state.focus)??missions[0])
  const mission=type==='mission'?findMission(lesson)??defaultMission:undefined
  const topic=mission?undefined:findLesson(lesson||'')
  const task=type==='code'?sqlExercises.find(x=>x.id===contextId&&x.lesson===topic?.id):undefined
  const js=type==='code'?jsTasks.find(t=>'js-'+t.id===contextId&&jsLessons[t.id]===topic?.id):undefined
  const git=type==='code'?gitTasks.find(t=>'git-'+t.id===contextId&&gitLessons[t.id]===topic?.id):undefined
  const gitNote=git?state.git?.[git.id]?.note??'':''
  const yaml=type==='azure'?yamlTasks.find(x=>x.id===contextId&&x.lesson===topic?.id):undefined
  const draft=yaml?state.yaml?.[yaml.id]:undefined
  const yamlQuestion=yaml?[
    'Ich übe Azure Pipelines auf Deutsch. Stelle mir zuerst eine Rückfrage zur Konfiguration. Gib mir einen Hinweis, ohne die Lösung vorwegzunehmen. Korrigiere auch mein Deutsch.',
    yaml.mission, draft?.source??yaml.starter,
    draft?.comment?.trim()?'Mein Kommentar: '+draft.comment:'',
  ].filter(Boolean).join('\n\n'):undefined
  const dialog=type==='role'&&topic&&(contextId==='dialog-0'||contextId==='dialog-1')
  const talk=lesson==='vortrag'&&type==='conversation'?findTalk(contextId):undefined
  const radio=lesson==='radio'&&type==='conversation'?radioById(contextId):undefined
  const broadcast=radio?state.radio?.[radio.id]:undefined
  const grammar=lesson==='grammatik'&&type==='conversation'?findGrammar(contextId):undefined
  const article=lesson==='lesen'&&(type==='conversation'||type==='writing')?articles.find(a=>a.id===contextId):undefined
  const summary=type==='writing'&&article?state.reader?.[article.id]?.draft:undefined
  const id=incident?'sprachwerk.chat.einsatz.'+incident.id:
    mission?'sprachwerk.chat.mission.'+mission.id:'sprachwerk.chat.'+type+'.'+(topic?.id??'free')+(talk?'.talk.'+talk.id:radio?'.radio.'+radio.id:js?'.js.'+js.id:git?'.git.'+git.id:grammar?'.grammatik.'+grammar.id:article?'.reader.'+article.id:task?'.sql.'+task.id:yaml?'.yaml.'+yaml.id:dialog?'.'+contextId:'')
  const sqlQuestion=task?['Ich übe SQL auf Deutsch. Stelle mir zuerst eine Rückfrage zu meiner Abfrage. Bitte gib mir einen Hinweis, ohne die Lösung vorwegzunehmen.',task.goal,task.schema,state.sql?.[task.id]?.query??task.starter].join('\n\n'):undefined
  const [history,save]=useState<Turn[]>(()=>saved(id))
  const [nextIndex,increment]=useState(history.length)
  const {text,change,overflow,extra,handoff,labelDraft,pending,wait,restored,prior,priorCount,discardOnLeave,clearPrior,restorePrior}=
    useChatDraft(id,()=>talk?takeTalk(talk.id):dialog?takeDialog(topic!.id):'',!!dialog)
  const [dictating,lock]=useState(false)
  const [autoRead,auto]=useState(false)
  const [speed,pace]=useState(1)
  const [spoken,speak]=useState<Turn>()
  const [reviewing,review]=useState(false)
  const [latest,showLatest]=useState<Debrief>()
  const exchanges=useMemo(()=>mission?conversation(history):[],[mission,history])
  const busy=!!pending||dictating||reviewing
  const [error,warn]=useState('')
  const controller=useRef<AbortController|null>(null)
  const editor=useRef<HTMLTextAreaElement>(null)
  const log=useRef<HTMLDivElement>(null)
  const cancelButton=useRef<HTMLButtonElement>(null)
  const waitingForReply=useRef(false)
  useLayoutEffect(()=>{
    if(document.activeElement===document.body&&!document.hidden){
      if(pending)cancelButton.current?.focus({preventScroll:true})
      else if(waitingForReply.current)editor.current?.focus({preventScroll:true})
    }
    waitingForReply.current=!!pending
  },[pending])
  useEffect(()=>{
    function stop(){stopTutorVoice();speak(undefined)}
    function onVisibility(){if(document.hidden)stop()}
    window.addEventListener('pagehide',stop)
    document.addEventListener('visibilitychange',onVisibility)
    return ()=>{
      controller.current?.abort()
      window.removeEventListener('pagehide',stop)
      document.removeEventListener('visibilitychange',onVisibility)
    }
  },[])
  function showBook(start:Note|true){
    stopTutorVoice()
    speak(undefined)
    openBook(start)
  }
  useEffect(()=>{
    try{sessionStorage.setItem(id,JSON.stringify(history))}catch{/* In-memory fallback */}
    const view=log.current
    if(view){
      const last=view.lastElementChild
      const tall=last&&last.getBoundingClientRect().height>view.clientHeight-8
      view.scrollTop=tall?view.scrollTop+last.getBoundingClientRect().top-view.getBoundingClientRect().top-4:view.scrollHeight
    }
  },[history,id,pending,notebook])
  const selection=incident?topic!.id+'/'+contextId:
    talk?'vortrag/'+talk.id:js?topic!.id+'/js-'+js.id:radio?'radio/'+radio.id:grammar?'grammatik/'+grammar.id:article?'lesen/'+article.id:topic?.id??''
  function choose(m:string,l:string){
    if(busy)return
    if(prior?!confirm('Alle ungesendeten Entwürfe zu diesem Gespräch verwerfen und wechseln?'):
       overflow?!confirm('Diktat und Entwurf verwerfen und das Gespräch wechseln?'):
       text.trim()&&!confirm('Die ungesendete Nachricht verwerfen und das Gespräch wechseln?'))return
    discardOnLeave()
    if(m==='mission'){
      const chosen=findMission(l)??missions.find(v=>v.track===topic?.track)??defaultMission
      location.hash='tutor/mission/'+chosen.id
      return
    }
    const drop=((l.startsWith('vortrag/')||l.startsWith('grammatik/')||l.startsWith('radio/'))&&m!=='conversation')||(l.startsWith('lesen/')&&m!=='conversation'&&m!=='writing')
    const target=drop?'':(js||incident)&&l===selection&&m!==type?topic!.id:l
    location.hash='tutor/'+m+'/'+target
  }
  const sourceScope=git?'git':yaml?'yaml':task?'sql':dialog?'dialog':radio?'radio':'chat'
  const sourceTexts=useMemo(()=>history.map((turn,i)=>{
    const value=history[i-1]?.text
    if(!value||!turn.correction)return ''
    if(talk&&value.startsWith('Ich übe einen Kurzvortrag auf B2-Niveau.'))return value.includes(talkMarker)?talkOriginal(value,turn.correction):''
    if(incident)return incidentOriginal(value,turn.correction)
    if(js||article){
      const marker=js?'\n\nMeine Nachricht\n':'\n\nMeine Kurzfassung\n'
      const at=value.lastIndexOf(marker)
      if(at>=0)return value.slice(at+marker.length).trim()
      if(value.startsWith('Übe mit mir ein Gespräch über JavaScript auf Deutsch.')||
        value.startsWith('Diskutiere mit mir diesen Text auf Deutsch.')||
        value.startsWith('Prüfe nur meine Kurzfassung am Ende.'))return ''
    }
    return type==='writing'?value:noteOriginal(value,turn.correction,sourceScope)
  }),[history,sourceScope,talk,incident,js,article,type])
  const writingDraft=type==='writing'&&topic&&state.drafts[topic.id]?.trim()?state.drafts[topic.id]:undefined
  function insert(value:string){
    if(text.trim()&&text!==value&&!confirm('Deine ungesendete Nachricht ersetzen?'))return
    change(value)
    editor.current?.focus()
  }
  async function assess(){
    if(!mission||busy||!exchanges.length||history.at(-1)?.report)return
    stopTutorVoice()
    speak(undefined)
    warn('')
    review(true)
    const abort=controller.current=new AbortController()
    try{
      const response=await fetch('./api/assessment',{method:'POST',mode:'same-origin',redirect:'error',cache:'no-store',
        headers:{'Content-Type':'application/json','X-Sprachwerk':'1'},
        signal:abort.signal,body:JSON.stringify({mode:type,mission:mission.id,messages:exchanges})})
      if(!response.ok)throw Error(String(response.status))
      const report=await response.json()
      if(abort.signal.aborted)return
      if(!isDebrief(report)||report.rounds!==exchanges.length/2)throw Error('response')
      save(old=>old.map((turn,i)=>i===old.length-1?{...turn,report}:turn))
      showLatest(report)
    }catch(e){
      if(!abort.signal.aborted)warn((e as Error).message==='429'?'Ein Auftrag läuft noch. Bitte versuche es gleich erneut.':
        'Die Auswertung konnte nicht geladen werden. Dein Gespräch und dein Entwurf bleiben erhalten.')
    }finally{
      review(false)
    }
  }
  async function submit(draft:string){
    const value=draft.trim()
    if(!value||busy)return
    stopTutorVoice()
    speak(undefined)
    const user:Turn={role:'user',text:value}
    const context=conversation(history,user)
    const abort=controller.current=new AbortController()
    showLatest(undefined)
    warn(''); wait(value);change('')
    try{
      const response=await fetch('./api/tutor',{method:'POST',mode:'same-origin',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json','X-Sprachwerk':'1'},
        signal:abort.signal,body:JSON.stringify({mode:type,mission:mission?.id,lesson:js||incident?undefined:topic?.id,messages:context})})
      if(!response.ok)throw Error(response.status.toString())
      const {reply,correction,explanation}=await response.json()
      if(abort.signal.aborted)return
      if(typeof reply!=='string'||!reply.trim()||reply.length>9000||![correction,explanation].every(v=>v==null||typeof v==='string'))throw Error('response')
      labelDraft(false)
      const answer:Turn={role:'assistant',text:reply,correction,explanation}
      if(autoRead&&!document.hidden)speak(answer)
      increment(index=>index+2)
      save(old=>[...old,user,answer].slice(-60))
    }catch(e){
      change(value)
      if(!abort.signal.aborted)warn((e as Error).message==='429'?'Ein Auftrag läuft noch. Bitte versuche es gleich erneut.':
        'Keine Antwort von Codex. Prüfe deine Internetverbindung, „codex login status“ und dein Nutzungslimit. Deine Nachricht steht unten bereit.')
    }finally{
      wait('')
    }
  }
  return <main className="narrow stack chat">
    <div className="row between"><h1>Gespräch mit KI</h1><span className="badge"><MessagesSquare/>Codex · lokal</span></div>
    <p className="muted">{incident?'Erst beim Senden erhält OpenAI deine Nachricht und bis zu zehn frühere Gesprächsrunden zu diesem Fall.':
      mission?'Beim Senden erhält OpenAI deine Nachricht. Für Antworten und Auswertungen gehen auch die Situation und bis zu zehn Gesprächsrunden an OpenAI.':'Nur auf diesem PC verfügbar. Erst beim Senden erhält OpenAI deine Nachricht, bis zu zehn Gesprächsrunden und die gewählte Lektion.'} Codex erhält kein Audio. Es gilt dein Codex-Limit. Lass private Daten weg.</p>
    {unavailable&&<p role="alert" className="warning">Das Korrekturheft konnte nicht gelesen oder gespeichert werden.</p>}
    {notebook?<Notebook notes={notes} start={notebook===true?undefined:notebook} forget={forget} rate={rate} close={()=>{
      openBook(false)
      requestAnimationFrame(()=>editor.current?.focus())
    }}/>:<div className="panel stack">
      <div className="row chat-filters">
        <label>Modus<select value={type} disabled={busy} onChange={e=>choose(e.target.value,selection)}>
          {Object.entries(modes).map(([m,[label]])=><option key={m} value={m}>{label}</option>)}
        </select></label>
        {mission?<MissionPicker mission={mission} choose={id=>choose(type,id)} busy={busy}/>:<label>Lektion<select value={selection} disabled={busy} onChange={e=>choose(type,e.target.value)}>
          {incident&&<option value={selection}>Störungsanalyse · {incident.title}</option>}
          {js&&<option value={selection}>JavaScript · {js.title}</option>}
          {talk&&<option value={selection}>Kurzvortrag · {talk.title}</option>}
          {radio&&<option value={selection}>Hörstudio · {radio.title}</option>}
          {grammar&&<option value={selection}>Fehlersuche · {grammar.title}</option>}
          {article&&<option value={selection}>Lesestudio · {article.title}</option>}
          <option value="">Ohne Lektion</option>{lessons.map(l=><option key={l.id} value={l.id}>{tracks[l.track].title} · {l.title}</option>)}
        </select></label>}
        <button className="icon" title="Verlauf dieses Gesprächs löschen" aria-label="Gespräch löschen" disabled={busy||!history.length} onClick={()=>{
          if(confirm('Diesen Gesprächsverlauf im aktuellen Tab löschen?')){stopTutorVoice();speak(undefined);showLatest(undefined);warn('');save([])}
        }}><Trash2/></button>
      </div>
      {mission?<MissionBrief mission={mission} started={!!history.length||!!pending} insert={insert} busy={busy}/>:
        !history.length&&!topic&&!lesson&&type==='conversation'&&<MissionLink open={()=>choose('mission','')} busy={busy}/>}
      <div className="conversation stack" ref={log} role="log" aria-label="Gespräch">
        {mission?<div className="bubble" role="group" aria-label="Tutor">
          <strong className="mission-person">{mission.role} · {mission.address==='du'?'per du':'per Sie'}</strong>
          <p>{mission.opening}</p>
          <ReadReply text={mission.opening} speed={speed} disabled={busy}/>
        </div>:!history.length && <div className="bubble" role="group" aria-label="Tutor">{incident?
          'Was weißt du schon sicher und was vermutest du noch? Erkläre mir, wie du die neue Meldung einordnest.':modes[type][1]}</div>}
        {history.map((turn,i)=><div key={nextIndex-history.length+i} role="group" aria-label={turn.role==='user'?'Du':'Tutor'} className={'bubble '+turn.role}>
          <div className="prewrap"><Formatted text={turn.text}/></div>
          {turn.role==='assistant' && <>
            {(turn.correction||turn.explanation)&& <div className="correction">
              {turn.correction && <div role="group" aria-label="Korrektur" className="prewrap"><Formatted text={turn.correction}/></div>}
              {turn.explanation && <div role="group" aria-label="Erklärung"><Formatted text={turn.explanation}/></div>}
              {turn.correction&&sourceTexts[i]&&
                (notes.some(note=>sameNote(note,{original:sourceTexts[i],correction:turn.correction!}))?
                <button className="text-button" disabled={busy} onClick={()=>showBook({original:sourceTexts[i],correction:turn.correction!,explanation:turn.explanation||''})}><BookMarked/>Im Korrekturheft</button>:
                <button className="text-button" disabled={busy} onClick={()=>remember({original:sourceTexts[i],correction:turn.correction!,explanation:turn.explanation||''})}>
                  <Bookmark/>Original und Korrektur lokal merken
                </button>)}
            </div>}
            <ReadReply text={turn.text} auto={autoRead&&spoken===turn} speed={speed} disabled={busy}/>
            {mission&&turn.report&&i!==history.length-1&&<AssessmentPanel mission={mission} report={turn.report} busy={busy}/>}
          </>}
        </div>)}
        {pending&&<><div className="bubble user" role="group" aria-label="Du">{pending}</div><div className="muted">Codex antwortet …</div></>}
      </div>
      {mission?!!exchanges.length&&!pending&&<RequestFeedback mission={mission} report={history.at(-1)?.report}
        rounds={exchanges.length/2} busy={busy} reviewing={reviewing} fresh={!!latest&&latest===history.at(-1)?.report}
        request={assess} cancel={()=>controller.current?.abort()} resume={()=>{showLatest(undefined);editor.current?.focus()}}/>:talk&&!pending?<small>„{talk.title}“ · Nur Text, kein Audio. Entferne private Daten vor dem Senden.</small>:radio&&!pending?<div className="row wrap">
        {broadcast?.checked?<><button className="secondary" disabled={busy}
          onClick={()=>insert(radioPrompt(radio,broadcast.reply))}>Hörbeitrag einsetzen</button>
          <small>Transkript{broadcast.reply.trim()?' und deine Meinung':''}. Die Notizen bleiben auf deinem Gerät. Prüfe den Text vor dem Senden.</small></>:
          <small>Beantworte zuerst die Fragen im Hörstudio, um das Gespräch einzusetzen.</small>}
      </div>:incident&&!pending?incident.question?<div className="row wrap">
        <button className="secondary" disabled={busy} onClick={()=>insert(incident.question!)}>Fall einsetzen</button>
        <small>Ausgangslage, neue Meldung und deine Texte zu diesem Fall. Prüfe die Nachricht vor dem Senden. Dein Entwurf in der Störungsanalyse bleibt unverändert.</small>
      </div>:<p className="warning" role="status">Die Störungsanalyse wurde zurückgesetzt. Du kannst dein Gespräch fortsetzen. Prüfe deinen Entwurf vor dem Senden.</p>:js&&!pending?<div className="row wrap">
        <button className="secondary" disabled={busy} onClick={()=>insert(jsPrompt(js,jsDraft(state,js)))}>JavaScript-Frage einsetzen</button>
        <small>„{js.title}“ · Nur diese Aufgabe, dein Code und ggf. deine Nachricht. Entferne private Daten vor dem Senden.</small>
      </div>:git&&!pending?<div className="row wrap">
        <button className="secondary" disabled={busy} onClick={()=>insert(gitPrompt(git,gitNote))}>Git-Frage einsetzen</button>
        <small>Auftrag{gitNote.trim()?' und deine Teamnachricht':''}. Entferne private Daten vor dem Senden.</small>
      </div>:grammar&&!pending?<div className="row wrap">
        <button className="secondary" disabled={busy} onClick={()=>insert(tutorExercise(grammar))}>Grammatikfrage einsetzen</button>
        <small>„{grammar.title}“ · Prüfe die beiden Beispielsätze vor dem Senden.</small>
      </div>:article&&!pending?<div className="row wrap">
        <button className="secondary" disabled={busy} onClick={()=>insert(readingPrompt(article,summary))}>
          {summary?.trim()?'Text und Kurzfassung einsetzen':'Lesetext einsetzen'}
        </button>
        <small>„{article.title}“ · Prüfe den Entwurf vor dem Senden.</small>
      </div>:yamlQuestion&&!pending?<div className="row wrap">
        <button className="secondary" disabled={busy} onClick={()=>insert(yamlQuestion)}>YAML-Frage einsetzen</button>
        <small>Aufgabe und YAML{draft?.comment?.trim()?' mit deinem Kommentar':''}. Entferne private Daten vor dem Senden.</small>
      </div>:sqlQuestion&&!pending?<div className="row wrap">
        <button className="secondary" disabled={busy} onClick={()=>insert(sqlQuestion)}>SQL-Frage einsetzen</button>
        <small>Aufgabe, Schema und deine Abfrage</small>
      </div>:handoff&&text&&!pending?<small>Entwurf aus dem Dialogtraining. Prüfe deinen Text vor dem Senden.</small>:(!history.length||writingDraft)&&!pending&&<div className="row wrap">
        {!history.length&&<button className="secondary" disabled={busy} onClick={()=>insert(modes[type][2])}>Vorschlag einsetzen</button>}
        {topic && <button className="secondary" disabled={busy} onClick={()=>insert(writingDraft??(type==='writing'?topic.writing.task:topic.speaking.task+' Bitte spiele mein Gegenüber.'))}>{writingDraft?'Entwurf einsetzen':'Aufgabe einsetzen'}</button>}
      </div>}
      {error && <p role="alert" className="warning">{error}</p>}
      {restored&&<p role="status" className="soft">{restored.interrupted?
        'Die letzte Anfrage wurde unterbrochen. Prüfe deinen Text vor dem erneuten Senden.':
        'Dein Entwurf ist noch da. Er bleibt bis zum Neuladen in diesem Tab.'}</p>}
      {prior&&!pending&&<details>
        <summary>Voriger Entwurf zu diesem Gespräch{priorCount>1?' (1 von '+priorCount+')':''}</summary>
        <p className="prewrap">{prior.text}</p>
        {prior.overflow&&<p className="prewrap">{prior.overflow}</p>}
        <div className="row wrap">
          <button type="button" className="secondary" disabled={busy} onClick={()=>{
            if((text.trim()||overflow)&&!confirm('Aktuellen Entwurf durch den vorigen ersetzen?'))return
            restorePrior()
            editor.current?.focus()
          }}>Vorigen Entwurf einsetzen</button>
          <button type="button" className="text-button" disabled={busy} onClick={clearPrior}>Vorigen Entwurf verwerfen</button>
        </div>
      </details>}
      <form className="stack tutor-composer"
        onKeyDown={e=>{if(e.key==='Enter'&&e.repeat&&e.target instanceof HTMLButtonElement)e.preventDefault()}}
        onSubmit={e=>{e.preventDefault();submit(text)}}>
        <div className="row chat-input">
          <textarea enterKeyHint="send" aria-describedby="chat-key-hint" maxLength={8000} placeholder="Schreib auf Deutsch …" aria-label="Deine Nachricht" rows={3}
            disabled={busy} value={text} ref={editor} onChange={e=>change(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(!e.repeat)submit(text)}}}/>
          {/* Separate nodes keep a cancel click from activating the restored submit button. */}
          {pending?<button key="cancel" ref={cancelButton} className="secondary" type="button" onClick={e=>{e.preventDefault();controller.current?.abort()}} aria-label="Antwort abbrechen"><Square/></button>:
            <button key="send" className="primary" type="submit" disabled={busy||!text.trim()} aria-label="Senden"><ArrowUp/></button>}
        </div>
        <small id="chat-key-hint">Eingabe sendet an OpenAI. Umschalt + Eingabe fügt einen Zeilenumbruch ein.</small>
      </form>
      <div className="chat-speech stack" inert={reviewing}>
        {!pending&&<TutorMic text={text} change={change} lock={lock} editor={editor} overflow={overflow} extra={extra}/>}
        <div className="row wrap between">
          <label className="row checkbox">
            <input type="checkbox" checked={autoRead} disabled={busy} onChange={event=>{
              auto(event.target.checked)
              if(!event.target.checked){stopTutorVoice();speak(undefined)}
            }}/>Neue Antworten automatisch vorlesen
          </label>
          <label className="voice-speed">Sprechtempo
            <select value={speed} disabled={busy} onChange={event=>pace(Number(event.target.value))}>
              {[.75,.9,1,1.15,1.3].map(n=><option key={n} value={n}>{n.toLocaleString('de')}×</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="row between wrap">
        <small>Der Verlauf bleibt in diesem Tab. KI-Antworten können Fehler enthalten.</small>
        <div className="row wrap">
          <button disabled={busy} className="text-button" onClick={()=>showBook(true)}><BookMarked/>Korrekturheft ({notes.length})</button>
          {ready>0&&<small>{ready} zu üben</small>}
        </div>
      </div>
    </div>}
    {incident?<a className="text-button" href={'#einsatz/'+incident.id}>Zurück zur Störungsanalyse</a>:
      talk?<a className="text-button" href={'#vortrag/'+talk.id}>Zurück zum Kurzvortrag</a>:
      radio?<a className="text-button" href={'#radio/'+radio.id}>Zurück ins Hörstudio</a>:
      js?<a className="text-button" href={'#js/'+js.id}>Zurück ins JavaScript-Labor</a>:
      git?<a className="text-button" href={'#git/'+git.id}>Zurück ins Git-Labor</a>:
      grammar?<a className="text-button" href={from==='plan'?'#plan':'#grammatik/'+(trackKeys.find(k=>k===from)??'mix')}>
      {from==='plan'?'Zurück zur Tagesrunde':'Zurück zur Fehlersuche'}
    </a>:
      article?<a className="text-button" href={'#lesen/'+article.id}>Zurück zum Lesestudio</a>:
      yaml?<a className="text-button" href={'#yaml/'+yaml.id}>Zurück zur YAML-Werkstatt</a>:
      dialog?<a className="text-button" href={'#dialog/'+topic!.id}>Zurück zum Dialogtraining</a>:
      task?<a className="text-button" href={'#sql/'+task.id}>Zurück ins SQL-Labor</a>:
      topic&&<a className="text-button" href={'#lesson/'+topic.id+'/'+(type==='role'?'speaking':type==='writing'?'writing':type==='conversation'?'reading':'lab')}>Zurück zur Lektion</a>}
  </main>
}
