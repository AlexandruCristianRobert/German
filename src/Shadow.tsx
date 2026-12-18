import { useState } from 'react'
import { ArrowRight, Check, ChevronLeft, Ear, Eye, EyeOff, Headphones, Lightbulb, MessagesSquare, Mic, Play, Square, Volume2 } from 'lucide-react'
import { byTrack, findLesson, trackKeys, tracks } from './content'
import { shadow } from './content/shadow'
import { markSpoken, nextTopic, phraseFile, shadowQueue } from './shadowPractice'
import { ShadowRecorder } from './ShadowRecorder'
import { usePhrases } from './usePhrases'
import { useStudy } from './store'
import { localDay, type Rating } from './learning'
import { localTutor } from './ui'
import './shadow.css'

function Highlight({text,focus}:{text:string;focus:string}){
  const pos=text.indexOf(focus)
  return pos===-1?text:<>{text.slice(0,pos)}<mark>{focus}</mark>{text.slice(pos+focus.length)}</>
}

function preference(key:string,fallback:string){
  try{return sessionStorage.getItem('sprachwerk.shadow.'+key)??fallback}catch{return fallback}
}
function remember(key:string,value:string){
  try{sessionStorage.setItem('sprachwerk.shadow.'+key,value)}catch{/* session storage unavailable */}
}

export default function Shadow({start,topic,advance}:{start?:string;topic?:string;advance?:()=>void}){
  const {state,set,now}=useStudy()
  const filter=findLesson(start??'')?.track??trackKeys.find(k=>k===start)??'mix'
  const queue=shadowQueue(state,filter,now)
  const [lesson]=useState(()=>queue.find(l=>l.id===(topic||start))??queue[0])
  const id=lesson.id
  const item=shadow[id]
  const [speed,pace]=useState(()=>[.75,.9,1].find(n=>String(n)===preference('speed','0.9'))??.9)
  const [show,reveal]=useState(()=>preference('show','true')!=='false')
  const [own,tick]=useState(false)
  const [silent,read]=useState(false)
  const [done,finish]=useState(false)
  const [recording,lock]=useState(false)
  const p=usePhrases(id,speed)
  const {line,phase,heard,busy}=p
  const repeating=phase==='pause'
  const ready=heard.every(Boolean)||silent
  const memory=state.shadow?.[id]
  const next=nextTopic(state,filter,now,id)
  const due=queue.filter(l=>(state.shadow?.[l.id]?.due??Infinity)<=now.getTime()).length
  const status=phase==='failed'?'Ton nicht verfügbar. Versuche es erneut oder übe mit dem Text.':
    phase==='loading'?'Audio lädt …':phase==='playing'?'Hör zu':repeating?'Jetzt nachsprechen':
    phase==='finished'?'Noch einmal ohne Ton':heard[line]?'Schon gehört':'Bereit zum Hören'
  function grade(rating:Rating){
    if(done||busy||recording||!ready||!own)return
    set(s=>markSpoken(s,id,rating))
    finish(true)
  }
  const Frame=advance?'div':'main'
  return <Frame className="narrow stack shadow">
    {!advance&&<>
    <a className="text-button" href="#practice/speaking"><ChevronLeft/>Sprechen</a>
    <div className="row wrap between">
      <h1>Sprechtraining</h1>
      <span className="muted">{due?due+' zur Wiederholung':queue.filter(l=>state.shadow?.[l.id]?.day===localDay(now)).length+' heute geübt'}</span>
    </div>
    <select value={id} disabled={recording} aria-label="Thema zum Nachsprechen" onChange={e=>{
      const lesson=findLesson(e.target.value)!
      location.hash='shadow/'+(filter==='mix'?'mix':lesson.track)+'/'+lesson.id
    }}>
      {trackKeys.map(t=><optgroup key={t} label={tracks[t].title}>{byTrack(t).map(l=>{
        const m=state.shadow?.[l.id]
        return <option key={l.id} value={l.id}>{l.title}{m&&m.due<=now.getTime()?' · fällig':m?' · geübt':''}</option>
      })}</optgroup>)}
    </select>
    </>}
    <section className="panel stack">
      <div className="row between wrap">
        <h2 className="row"><Headphones size={22}/>Hören und nachsprechen</h2>
        <label className="row">Tempo
          <select aria-label="Sprechtempo" value={speed} disabled={busy||recording} onChange={e=>{pace(Number(e.target.value));remember('speed',e.target.value)}}>
            {[.75,.9,1].map(n=><option key={n} value={n}>{n.toLocaleString('de')}×</option>)}
          </select>
        </label>
      </div>
      <p>Sprich jeden Satz in der Pause laut nach. Wähle einen Satz, um ihn einzeln zu üben.</p>
      <audio ref={p.audio} preload="none"/>
      <div className={'shadow-stage'+(repeating?' shadow-repeat':'')}>
        <div className="row between wrap">
          <div className="row">{repeating?<Mic/>:<Ear/>}
            <strong aria-live="polite">{status} · Satz {line+1}</strong>
          </div>
          {repeating&&<strong className="shadow-time">{p.seconds} s</strong>}
        </div>
        <progress value={p.progress} max={1} aria-label={repeating?'Sprechpause':'Wiedergabe'}/>
        <div className="row wrap shadow-player">
          <button type="button" className="primary" disabled={recording}
            onClick={()=>busy?p.stop():p.play(0,true)}>
            {busy?<><Square/>Stopp</>:<><Play/>Alle mit Pausen</>}
          </button>
          <button type="button" className="text-button" onClick={()=>{reveal(!show);remember('show',String(!show))}}>
            {show?<><EyeOff/>Text ausblenden</>:<><Eye/>Text zeigen</>}
          </button>
        </div>
      </div>
      <div className="stack shadow-lines" role="group" aria-label="Sätze">
        {item.lines.map((text,i)=><button type="button" key={i} className="row shadow-line" disabled={recording}
          aria-pressed={i===line} onClick={()=>p.play(i)}>
          <span>{i+1}</span><span className="grow">{show?<Highlight text={text} focus={item.focus}/>:('Satz '+(i+1))}</span>
          {heard[i]&&<Check aria-label="Gehört" size={20}/>}
        </button>)}
      </div>
      <div className="row wrap between">
        <button className="secondary" disabled={recording} onClick={()=>p.play(line)}><Volume2/>Satz {line+1} anhören</button>
        <small>{heard.filter(Boolean).length} von 3 gehört</small>
      </div>
      {show&&<div className="shadow-tip row"><Lightbulb size={20}/><p>{item.tip}</p></div>}
      <details>
        <summary>Ohne Audio üben</summary>
        <label className="row checkbox"><input type="checkbox" checked={silent} onChange={e=>read(e.target.checked)}/>Ich habe alle drei Sätze laut gelesen.</label>
      </details>
    </section>
    <section className="panel stack">
      <h2>Deine Stimme · Satz {line+1}</h2>
      <p>Wie klingen Betonung und Pausen im Vergleich? Nimm dich auf Wunsch auf und höre beide Fassungen nacheinander. Die Aufnahme stoppt den Übungsdurchlauf.</p>
      {item.lines.map((text,i)=><div key={i} hidden={line!==i}>
        <ShadowRecorder expected={text} visible={show} current={line===i} model={phraseFile(id,i)} speed={speed} busy={busy} stop={p.stop} onBusy={lock}/>
      </div>)}
      <small>Beim Themenwechsel oder Verlassen werden deine Aufnahmen verworfen. Du beurteilst die Aussprache selbst.</small>
    </section>
    <section className="panel stack">
      <h2>Jetzt frei sprechen</h2>
      <p className="task">{item.transfer}</p>
      {done&&memory?<div role="status" className="feedback good">
        <h3>Sprechtraining abgeschlossen</h3>
        <p>Zur Wiederholung am {new Date(memory.due).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})} Uhr.</p>
      </div>:<>
        {!ready?<p className="muted">Hör zuerst alle drei Sätze an oder übe oben ohne Audio.</p>:
          <label className="row checkbox"><input type="checkbox" checked={own} onChange={e=>tick(e.target.checked)}/>Ich habe eine eigene Antwort laut gesprochen.</label>}
        {ready&&own&&<>
          <h3>Wie flüssig war deine Antwort?</h3>
          <div className="row wrap">
            <button disabled={busy||recording} className="secondary" onClick={()=>grade('again')}>Noch unsicher</button>
            <button disabled={busy||recording} className="primary" onClick={()=>grade('good')}>Ziemlich flüssig</button>
            <button disabled={busy||recording} className="secondary" onClick={()=>grade('easy')}>Mühelos</button>
          </div>
        </>}
      </>}
      {localTutor&&<a href={'#tutor/role/'+id} className="text-button"><MessagesSquare/>Rollenspiel mit KI zur Lektion</a>}
    </section>
    {advance?done&&<button className="primary" onClick={advance}>Weiter<ArrowRight/></button>:<div className="row between wrap">
      <a className="text-button" href={'#lesson/'+id+'/speaking'}>Sprechaufgabe der Lektion</a>
      <a className={done?'primary':'secondary'} href={'#shadow/'+filter+'/'+next.id}>Nächstes Thema<ArrowRight/></a>
    </div>}
  </Frame>
}
