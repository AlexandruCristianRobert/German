import { useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, Headphones, PencilLine, Rewind, RotateCcw } from 'lucide-react'
import { byTrack, findLesson, trackKeys, tracks } from './content'
import { compareDictation, createReviewTracker, wordCount, type Correction } from './dictationLogic'
import { recommended, record } from './learning'
import { Player } from './Media'
import { useStudy } from './store'
import type { Lesson, Track } from './types'
import './dictation.css'

const firstReview = createReviewTracker(() => window.sessionStorage)
const drafts = new Map<string,string>()
const kinds = {
  case: 'Groß- und Kleinschreibung',
  different: 'Andere Schreibweise oder anderes Wort',
  missing: 'Fehlt',
  extra: 'Zu viel',
}

function Tip({error}: {error: Correction}) {
  if (error.kind === 'extra') return <>Streiche „{error.actual}“ und hör dir die Verbindung noch einmal an.</>
  if (error.kind === 'missing') return <>Hör die Stelle langsamer an und ergänze den markierten Teil.</>
  if (error.kind === 'case') return <>Du hast „{error.actual}“ geschrieben. Vergleiche die Groß- und Kleinbuchstaben.</>
  return <>Du hast „{error.actual}“ geschrieben. Lies beide Formen laut und prüfe auch die Endung.</>
}

function Recording({lesson}: {lesson: Lesson}) {
  const box = useRef<HTMLDivElement>(null)
  function rewind(seconds?: number) {
    const audio = box.current?.querySelector('audio')
    if (audio) audio.currentTime = seconds ? Math.max(0, audio.currentTime - seconds) : 0
  }
  return <div ref={box} className="dict-recording">
    <Player file={lesson.id+'-listening'}/>
    <div className="row wrap">
      <button className="text-button" type="button" onClick={() => rewind(5)}><Rewind/>5 Sekunden zurück</button>
      <button className="text-button" type="button" onClick={() => rewind()}><RotateCcw/>Zum Anfang</button>
    </div>
  </div>
}

function Attempt({lesson}: {lesson: Lesson}) {
  const {set} = useStudy()
  const [text,write] = useState(() => drafts.get(lesson.id) ?? '')
  const [reviewed,review] = useState(false)
  const editor = useRef<HTMLTextAreaElement>(null)
  const summary = useRef<HTMLHeadingElement>(null)
  const count = wordCount(text)
  const result = useMemo(() => reviewed ? compareDictation(lesson.listening,text) : null,
    [reviewed,lesson,text])

  function change(value: string) {
    drafts.set(lesson.id,value)
    write(value)
  }
  function check() {
    if (!count) return
    if (firstReview(lesson.id)) {
      const now = new Date()
      set(s => record(s,now))
    }
    review(true)
    requestAnimationFrame(() => summary.current?.focus())
  }
  function edit(error: Correction) {
    editor.current?.focus()
    editor.current?.setSelectionRange(error.start,error.end)
  }
  function insert(letter: string) {
    const box = editor.current
    if (!box || (text.length >= box.maxLength && box.selectionStart === box.selectionEnd)) return
    box.setRangeText(letter,box.selectionStart,box.selectionEnd,'end')
    change(box.value)
    box.focus()
  }
  function restart() {
    change('')
    review(false)
    editor.current?.focus()
  }

  return <>
    <section className="panel stack">
      <h2 className="row"><Headphones aria-hidden="true"/>{lesson.title}</h2>
      <Recording lesson={lesson}/>
      <details>
        <summary>Hinweis mit Satzanfängen</summary>
        <p>Höre zuerst den ganzen Text. Stell dann das Tempo auf 0,85× und pausiere nach jedem Satz.</p>
        <ol className="dict-hints">
          {lesson.listening.split(/(?<=[.!?])\s+/u).map((s,i) =>
            <li key={i}>{s.split(/\s+/u).slice(0,2).join(' ')} …</li>)}
        </ol>
      </details>
      <div>
        <div className="row between wrap dict-caption">
          <label htmlFor="dict-text">Dein Diktat</label>
          <small>{count} von {wordCount(lesson.listening)} Wörtern</small>
        </div>
        <textarea id="dict-text" ref={editor} value={text} onChange={e => change(e.target.value)}
          rows={6} maxLength={2400} autoCapitalize="off" autoCorrect="off" spellCheck={false}
          aria-describedby="dict-note" placeholder="Schreib mit, was du hörst …"/>
        <div className="dict-letters" role="group" aria-label="Deutsche Sonderzeichen">
          {[...'äöüßÄÖÜ'].map(letter => <button key={letter} type="button" className="secondary"
            aria-label={letter+' einfügen'} onClick={() => insert(letter)}>{letter}</button>)}
        </div>
        <small id="dict-note">Satzzeichen und zusätzliche Leerzeichen sind egal. Achte auf Groß- und Kleinschreibung.</small>
      </div>
      <div className="row wrap">
        <button type="button" disabled={!count} className="primary" onClick={check}>
          {reviewed ? 'Zur Auswertung' : 'Diktat prüfen'}<ArrowRight/>
        </button>
        {reviewed && <button className="secondary" type="button" onClick={restart}><RotateCcw/>Neuer Versuch</button>}
      </div>
      <small>Pro Hörtext zählt in diesem Tab der erste Versuch als Übung. Dein Text bleibt nur bis zum Neuladen der Seite erhalten.</small>
    </section>
    {result && <section className="panel stack dict-result">
      <div>
        <h2 ref={summary} tabIndex={-1}>
          {!result.errors.length && <Check aria-hidden="true"/>}
          {result.correct} von {result.total} Wörtern richtig
          {result.extra > 0 && ' · '+result.extra+' zusätzlich'}
        </h2>
        <p>{result.errors.length
          ? 'Wähle eine Stelle aus und verbessere sie direkt in deinem Text. Die Auswertung passt sich beim Schreiben an.'
          : 'Sehr gut! Alle Wörter stimmen mit dem Hörtext überein.'}</p>
      </div>
      <details>
        <summary>Ganzes Transkript anzeigen</summary>
        <p>{lesson.listening}</p>
      </details>
      {result.errors.length > 0 && <ol className="dict-issues">
        {result.errors.map((error,i) => <li key={i}>
          <div className="row between wrap">
            <strong>{kinds[error.kind]}</strong>
            <button type="button" className="text-button" onClick={() => edit(error)}
              aria-label={'Stelle '+(i+1)+' im Text ändern, '+kinds[error.kind]+' „'+(error.expected || error.actual)+'“'}>
              <PencilLine aria-hidden="true"/>Im Text ändern
            </button>
          </div>
          <p>{error.before} <mark>{error.expected || error.actual}</mark> {error.after}</p>
          <small><Tip error={error}/></small>
        </li>)}
      </ol>}
    </section>}
  </>
}

export function Dictation({lessonId}: {lessonId?: string}) {
  const {state} = useStudy()
  const [lesson] = useState(() => findLesson(lessonId ?? '') ?? recommended(state))
  const group = byTrack(lesson.track)
  const next = group[(group.indexOf(lesson)+1)%group.length]
  return <main className="narrow stack dictation">
    <h1>Diktat</h1>
    <p>Hör dir die Aufnahme an und schreib möglichst genau mit. Du kannst jederzeit pausieren und zurückspulen.</p>
    <div className="dict-select">
      <label>Lernpfad
        <select value={lesson.track} onChange={e => {location.hash = 'dictation/'+byTrack(e.target.value as Track)[0].id}}>
          {trackKeys.map(track => <option key={track} value={track}>{tracks[track].title}</option>)}
        </select>
      </label>
      <label>Lektion
        <select value={lesson.id} onChange={e => {location.hash = 'dictation/'+e.target.value}}>
          {group.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </label>
    </div>
    <Attempt key={lesson.id} lesson={lesson}/>
    <div className="row between wrap">
      <a className="text-button" href={'#lesson/'+lesson.id+'/listening'}><ChevronLeft/>Zur Höraufgabe</a>
      <a className="secondary" href={'#dictation/'+next.id}>Nächstes Diktat<ArrowRight/></a>
    </div>
  </main>
}
