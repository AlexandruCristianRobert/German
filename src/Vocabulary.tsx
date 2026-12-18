import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowLeftRight, ArrowUpRight, BookPlus, CalendarDays, Check, ChevronDown, ChevronRight, Layers, PencilLine, Search } from 'lucide-react'
import { GermanKeys } from './GermanKeys'
import { deck, findLesson, trackKeys, tracks, type Card } from './content'
import { dueCards, localDay, normalize, schedule, type Rating, type State } from './learning'
import { rateFlashcard, shortReview } from './flashcards'
import { Speaker } from './Media'
import { useStudy } from './store'
import { SaveWord } from './ui'
import './vocabulary.css'

const ReviewPlanner=lazy(()=>import('./ReviewPlanner'))
const Recall=lazy(()=>import('./Recall'))

function Pronunciation({card}: {card: Card}) {
  return <Speaker key={card.id} file={card.lesson.id+'-word-'+card.index} text={card.de}/>
}

const ratings = { again: 'Nochmal', good: 'Gewusst', easy: 'Leicht' }
function nextInterval(state: State, id: string, rating: Rating) {
  const now=Date.now()
  const next=schedule(state,id,rating,now)
  if(next===state)return 'am '+new Date(state.reviews[id].due).toLocaleString('de-DE',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})
  const delay = next.reviews[id].due-now
  if (delay < 86400000) return 'in ' + Math.round(delay / 60000) + ' Min.'
  const days = delay / 86400000
  return days === 1 ? 'in 1 Tag' : 'in ' + days + ' Tagen'
}

type RoundProps = { cards: Card[]; onFinish: (recalled:boolean) => void }

// Lesson mode awards one exercise through the parent after the complete round.
export function WordRound({cards,onFinish}: RoundProps) {
  return <Practice key={cards[0]?.id} cards={cards} onFinish={onFinish}/>
}

function Practice({cards,onFinish,standalone}: RoundProps & {standalone?: boolean}) {
  const {state,set,now} = useStudy()
  const [index,advance] = useState(0)
  const [unsure,repeat]=useState(false)
  const [shown,show] = useState(false)
  const [reverse,reverseDirection] = useState(false)
  const [attempt,write] = useState('')
  const prompt = useRef<HTMLHeadingElement>(null)
  const editor=useRef<HTMLInputElement>(null)
  const card = cards[index]
  const Heading = standalone ? 'h2' : 'h3'
  useEffect(() => {
    if (shown || index > 0) prompt.current?.focus()
  },[index,shown])

  function grade(rating: Rating) {
    const now = new Date()
    const flagged=unsure||rating==='again'||shortReview(state,card.id,now.getTime())
    repeat(flagged)
    set(s => standalone?rateFlashcard(s,card.id,rating,now):schedule(s,card.id,rating,now.getTime()))
    advance(index + 1)
    write('')
    show(false)
    if (index + 1 === cards.length) onFinish(!flagged)
  }

  if (!card) return <p role="status">Runde beendet.</p>
  return <section className="vocab-round" aria-label="Karteikarten">
    <div className="vocab-line">
      <strong aria-live="polite">Karte {index+1} von {cards.length}</strong>
      <SaveWord card={card}/>
    </div>
    <progress className="vocab-progress" aria-label="Bewertete Karten" value={index} max={cards.length}/>
    <div className="vocab-face">
      {shown ? <>
        <span lang="en" className="muted">{card.en}</span>
        <div className="vocab-term">
          <Heading ref={prompt} tabIndex={-1}>{card.de}</Heading>
          <Pronunciation card={card}/>
        </div>
        <p>{card.example}</p>
        {attempt.trim() && <p className="vocab-attempt">Deine Antwort <strong lang={reverse ? 'en' : 'de'}>{attempt.trim()}</strong></p>}
      </> : <>
        <button type="button" className="vocab-direction" title="Abfragerichtung wechseln"
          onClick={() => { reverseDirection(!reverse); write('') }}>
          <ArrowLeftRight size={17} aria-hidden="true"/>
          {reverse ? 'Deutsch → Englisch' : 'Englisch → Deutsch'}
        </button>
        <div className="vocab-term">
          <Heading ref={prompt} tabIndex={-1} lang={reverse ? 'de' : 'en'}>{reverse ? card.de : card.en}</Heading>
          {reverse && <Pronunciation card={card}/>}
        </div>
        <p className="muted">{reverse ? 'Was bedeutet der Ausdruck auf Englisch?' : 'Wie sagst du das auf Deutsch?'}</p>
      </>}
    </div>
    {shown ? <div role="group" aria-labelledby={'grade-'+card.id}>
      <p className="vocab-question" id={'grade-'+card.id}>Wie gut konntest du dich erinnern?</p>
      {shortReview(state,card.id,now.getTime())&&<p className="muted">Die kurze Wiederholung bleibt bis zum Termin offen.</p>}
      <div className="vocab-ratings">
        {(Object.keys(ratings) as Rating[]).map(rating =>
          <button type="button" key={rating} className={rating === 'good' ? 'primary' : 'secondary'} onClick={() => grade(rating)}>
            {ratings[rating]}<small>{nextInterval(state,card.id,rating)}</small>
          </button>)}
      </div>
    </div> : <form className="vocab-answer" onSubmit={e => { e.preventDefault(); show(true) }}>
      <input ref={editor} placeholder="Deine Antwort (optional)" aria-label="Deine Antwort (optional)" autoComplete="off"
        spellCheck={false} maxLength={240} value={attempt} onChange={e => write(e.target.value)}/>
      <button className="primary" type="submit">Antwort zeigen</button>
      {!reverse&&<GermanKeys editor={editor} change={write}/>}
    </form>}
  </section>
}

function whenDue(due: number, now: Date) {
  const date = new Date(due)
  if (due <= now.getTime()) return 'Fällig'
  if (localDay(date) === localDay(now)) return 'Heute, ' + date.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})
  return date.toLocaleDateString('de-DE',{day:'numeric', month:'short'})
}

function ListWord({card,onStart,onContext}: {card: Card; onStart: () => void;onContext:()=>void}) {
  const {state,now} = useStudy()
  const [expanded,toggle] = useState(false)
  const due = state.reviews[card.id]?.due
  return <li className="vocab-item" aria-label={card.de}>
    <button id={'entry-'+card.id} className="vocab-entry" type="button" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
      <span className="vocab-name"><strong>{card.de}</strong><span lang="en" className="muted">{card.en}</span></span>
      <span className={due <= now.getTime() ? 'vocab-due' : 'muted'}>{due == null ? 'Neu' : whenDue(due,now)}</span>
      <ChevronDown size={18} aria-hidden="true"/>
    </button>
    <SaveWord card={card}/>
    {expanded && <div className="vocab-example">
      <p>{card.example}</p>
      <div className="vocab-line">
        <a href={'#lesson/'+card.lesson.id}>{tracks[card.lesson.track].title} · {card.lesson.title} <ArrowUpRight size={15}/></a>
        <div className="row">
          <Pronunciation card={card}/>
          <button type="button" className="secondary" onClick={onStart}>Karte üben</button>
          <button type="button" className="secondary" onClick={onContext}>Im Satz üben</button>
        </div>
      </div>
    </div>}
  </li>
}

const labels = {all:'Alle', saved:'Gemerkt', due:'Fällig'}
type Filter = keyof typeof labels
const searchable = deck.map(card => {
  const text = normalize([card.de,card.en,card.example,card.lesson.title,tracks[card.lesson.track].title].join(' '))
  const ascii = text.replaceAll('ß','ss').replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue')
  return {card, text, ascii}
})
const numberOf = (n: number) => n === 1 ? '1 Karte' : n+' Karten'

export function Vocabulary({filter,scope}: {filter: string;scope?:string}) {
  const {state,now} = useStudy()
  const [query,search] = useState('')
  const [track,chooseTrack] = useState('all')
  const [status,chooseStatus] = useState<Filter>('all')
  const [limit,showMore] = useState(24)
  const [session,start] = useState<Card[]>(() => filter === 'due' ? dueCards(state,now.getTime()).slice(0,6) : [])
  const [context,launch]=useState<Card[]|null>(null)
  const previous=useRef('recall-start')
  function practice(cards:Card[],entry?:Card){
    previous.current=entry?'entry-'+entry.id:'recall-start'
    launch(cards)
  }
  const [finished,finish] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (session.length || finished) heading.current?.focus() }, [session,finished])

  if(filter==='termine')return <Suspense fallback={<main>Deine Termine werden geladen …</main>}><ReviewPlanner/></Suspense>

  if(filter==='context'||context){
    const subset=scope==='due'?dueCards(state,now.getTime()):scope==='saved'?deck.filter(c=>state.bookmarks[c.id]):
      scope&&scope!=='mix'?deck.filter(c=>c.lesson.id===scope||c.id===scope||c.lesson.track===scope):deck
    return <Suspense fallback={<main>Wörter im Satz werden geladen …</main>}>
      <Recall cards={context?context.filter(c=>status==='saved'?state.bookmarks[c.id]:status!=='due'||state.reviews[c.id]?.due<=now.getTime()):subset}
        lesson={findLesson(scope??'')?.id} onExit={context?()=>{
        launch(null)
        requestAnimationFrame(()=>(document.getElementById(previous.current)??heading.current)?.focus())
      }:undefined}/>
    </Suspense>
  }

  if (session.length) {
    const more=filter==='due'?dueCards(state,now.getTime()).filter(c=>!session.includes(c)):[]
    const repeat = session.filter(c => state.reviews[c.id]?.level === 0).length
    const back = filter === 'due'
      ? <a href="#words" className="secondary"><ArrowLeft size={17}/> Zum Wortschatz</a>
      : <button className="secondary" type="button" onClick={() => { start([]); finish(false) }}><ArrowLeft size={17}/> Zum Wortschatz</button>
    return <main className="vocab-session stack">
      <div className="vocab-line">
        <h1 ref={heading} tabIndex={-1}>{finished ? 'Runde geschafft!' : 'Wortschatz üben'}</h1>
        {!finished && back}
      </div>
      <div className="panel vocab-box">
        {finished ? <div className="vocab-summary stack">
          <Check size={32} aria-hidden="true"/>
          <h2>{numberOf(session.length)} geübt</h2>
          <p>{repeat ? numberOf(repeat) + (repeat === 1 ? ' braucht' : ' brauchen') + ' eine kurze Wiederholung.' :
            'Die nächsten Wiederholungen sind automatisch eingeplant.'}</p>
          {more.length>0&&<button className="primary" onClick={()=>{start(more.slice(0,6));finish(false)}}>Weiter üben · {more.length} fällig</button>}
          <a className="text-button" href="#words/termine"><CalendarDays/>Zum Wiederholungsplan</a>
          {back}
        </div> : <Practice standalone cards={session} onFinish={() => finish(true)}/>}
      </div>
      {!finished&&<div className="row wrap between">
        <small>Jede Karte zählt hier einmal pro Tag.</small>
        {filter==='due'&&dueCards(state,now.getTime()).length>0&&<a className="text-button" href="#words/context/due"><PencilLine/>Fällige Wörter im Satz üben</a>}
      </div>}
    </main>
  }

  const term = normalize(query)
  const matches = searchable.filter(({card,text,ascii}) =>
    (track === 'all' || card.lesson.track === track) && (text.includes(term) || ascii.includes(term))).map(item => item.card)
  const due = (card: Card) => state.reviews[card.id]?.due <= now.getTime()
  const byTime = (a: Card,b: Card) => state.reviews[a.id].due - state.reviews[b.id].due
  const queues = {
    all: matches,
    saved: matches.filter(c => state.bookmarks[c.id]),
    due: matches.filter(due).sort(byTime),
  }
  const visible = queues[status]
  const batch = [...visible.filter(due).sort(byTime), ...visible.filter(c => !state.reviews[c.id])].slice(0,6)
  const reviewed = deck.filter(c => state.reviews[c.id]).length

  return <main className="narrow stack vocab-index">
    <div className="vocab-line">
      <div>
        <h1 ref={heading} tabIndex={-1}>Wortschatz</h1>
        <p className="muted">{reviewed} von {deck.length} Karten geübt</p>
        <a className="text-button vocab-planner" href="#words/termine"><CalendarDays/>Wiederholungsplan</a>
      </div>
      {visible.length > 0 && <div className="row wrap">
        <button id="recall-start" className="secondary" onClick={()=>practice(visible)}><PencilLine/>Wörter im Satz</button>
        <button className="primary" type="button"
        onClick={() => start(batch.length ? batch : [...visible].sort(byTime).slice(0,6))}>
        <Layers size={19} aria-hidden="true"/>{batch.length ? numberOf(batch.length)+' üben' : 'Vorzeitig üben'}
      </button></div>}
    </div>
    <a className="row vocab-own" href="#eigen">
      <BookPlus/>
      <span className="grow">
        <strong>Eigene Karten</strong>
        <small>{state.own?.length?
          state.own.length+' gespeichert · '+state.own.filter(c=>c.review&&c.review.due<=now.getTime()).length+' fällig':
          'Sammle Ausdrücke und übe sie im eigenen Beispielsatz.'}</small>
      </span>
      <ChevronRight/>
    </a>
    <div className="panel vocab-box">
      <div className="vocab-tools">
        <label className="vocab-search">
          <Search size={19} aria-hidden="true"/>
          <input type="search" placeholder="Deutsch oder Englisch suchen" aria-label="Wortschatz durchsuchen"
            value={query} onChange={e => {search(e.target.value); showMore(24)}}/>
        </label>
        <select aria-label="Themenbereich" value={track} onChange={e => {chooseTrack(e.target.value); showMore(24)}}>
          <option value="all">Alle Themen</option>
          {trackKeys.map(id => <option key={id} value={id}>{tracks[id].title}</option>)}
        </select>
      </div>
      <div className="vocab-filters" role="group" aria-label="Karten filtern">
        {(Object.keys(labels) as Filter[]).map(key =>
          <button key={key} type="button" aria-pressed={key === status}
            onClick={() => {chooseStatus(key); showMore(24)}}>{labels[key]} <span>{queues[key].length}</span></button>)}
      </div>
      {visible.length ? <>
        <ul className="vocab-list">
          {visible.slice(0,limit).map(card => <ListWord key={card.id} card={card} onStart={() => start([card])} onContext={()=>practice([card],card)}/> )}
        </ul>
        {limit < visible.length && <button type="button" className="secondary vocab-more"
          onClick={() => showMore(limit+24)}>Weitere Karten anzeigen <ChevronDown size={17}/></button>}
      </> : <div className="vocab-summary stack" role="status">
        <p>{status === 'all' ? 'Keine passenden Karten gefunden.' : status === 'due' ? 'Hier ist gerade keine Karte fällig.' :
          'Hier sind noch keine Karten gemerkt. Mit dem Lesezeichen kannst du sie speichern.'}</p>
        <button type="button" className="secondary" onClick={() => {chooseStatus('all'); chooseTrack('all'); search('')}}>Alle Karten anzeigen</button>
      </div>}
    </div>
  </main>
}
