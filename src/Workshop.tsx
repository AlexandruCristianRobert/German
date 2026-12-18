import { useRef, useState } from 'react'
import { ArrowRight, BookOpen, Check, ChevronLeft, CircleCheck, CircleX, Play, RotateCcw } from 'lucide-react'
import { findLesson } from './content'
import { record } from './learning'
import { useStudy } from './store'
import { challenges, dailyCredits, type Challenge, type Selection } from './workshopLogic'
import './workshop.css'

const credits = dailyCredits(() => window.localStorage)

function Program({ item, selection }: { item: Challenge; selection: Selection }) {
  const [a, b] = item.fragments(selection)
  const [start, middle, end] = item.parts
  return <pre tabIndex={0} aria-label={'Code in ' + item.language}>
    <code>{start}<mark>{a}</mark>{middle}<mark>{b}</mark>{end}</code>
  </pre>
}

function Exercise({ item, next }: { item: Challenge; next: () => void }) {
  const { set } = useStudy()
  const [selection, select] = useState<Selection>(item.start)
  const [tested, test] = useState(false)
  const [word, type] = useState('')
  const [status, report] = useState<ReturnType<typeof credits.submit> | null>(null)
  const editor = useRef<HTMLSelectElement>(null)
  const summary = useRef<HTMLParagraphElement>(null)
  const lesson = findLesson(item.lesson)!
  const results = item.run(selection)
  const passing = results.filter(r => r.ok).length
  const ready = tested && passing === results.length
  const [before, after] = item.review.sentence.split('___')
  const complete = status === 'credited' || status === 'practiced'

  function change(updated: Selection) {
    select(updated)
    test(false)
    report(null)
  }

  return <>
    <section className="workshop-task panel stack" aria-labelledby="workshop-title">
      <div className="row wrap between">
        <h2 id="workshop-title">{item.title}</h2>
        <span className="badge">{item.language}</span>
      </div>
      <p>{item.goal}</p>
      <form className="stack" onSubmit={event => {
        event.preventDefault()
        test(true)
        requestAnimationFrame(() => summary.current?.focus())
      }}>
        <Program item={item} selection={selection}/>
        <div className="workshop-controls">
          {item.fields.map((field, i) =>
            <label key={field.label}>{field.label}
              <select ref={i === 0 ? editor : undefined} value={selection[i]} onChange={event => {
                const value = Number(event.target.value)
                change(i === 0 ? [value, selection[1]] : [selection[0], value])
              }}>
                {field.choices.map((option, j) => <option value={j} key={option}>{option}</option>)}
              </select>
            </label>)}
        </div>
        <div className="row wrap between">
          <button type="submit" className="primary"><Play/>Tests ausführen</button>
          <button type="button" className="text-button" onClick={() => {
            change(item.start)
            type('')
            editor.current?.focus()
          }}><RotateCcw/>Zurücksetzen</button>
        </div>
      </form>
      <p ref={summary} tabIndex={-1} role="status" className={'workshop-note ' +
        (tested ? ready ? 'feedback good' : 'feedback review' : 'muted')}>
        {!tested ? 'Ändere die markierten Stellen über die beiden Felder. Die Testfälle laufen als Simulation im Browser.'
          : ready ? 'Alle Tests bestanden! Ergänze jetzt den Kommentar zum Code.'
          : passing + ' von ' + results.length + ' Tests bestanden. Vergleiche die Werte und passe den Code an.'}
      </p>
      <table className="workshop-results" aria-label="Testfälle">
        <thead><tr><th scope="col">Eingabe</th><th scope="col">Erwartet</th><th scope="col">Ergebnis</th></tr></thead>
        <tbody>{results.map(result => <tr key={result.input}>
          <th scope="row">{result.input}</th>
          <td>{result.expected}</td>
          <td>{tested ? <span className={result.ok ? 'pass' : 'fail'}>
            {result.ok ? <CircleCheck size={17} aria-label="Bestanden"/> : <CircleX size={17} aria-label="Abweichung"/>}
            {result.actual}</span> : '–'}</td>
        </tr>)}</tbody>
      </table>
      {tested && !ready && <button className="text-button" onClick={() => editor.current?.focus()}>Code anpassen</button>}
      {ready && <p>{item.explain}</p>}
      <details>
        <summary>Lösung mit Erklärung</summary>
        <div className="stack">
          <Program item={item} selection={item.solution}/>
          <p>{item.explain}</p>
        </div>
      </details>
    </section>
    {ready && <section className="workshop-review panel stack" aria-labelledby="review-title">
      <h2 id="review-title">Deutsch im Code-Review</h2>
      <p id="review-tip">{item.review.instruction}</p>
      <form className="stack" onSubmit={event => {
        event.preventDefault()
        if (!word.trim() || complete) return
        const date = new Date()
        const result = credits.submit(item, selection, word, date)
        report(result)
        if (result === 'credited') set(s => record(s, date))
      }}>
        <div className="workshop-sentence soft">
          {before}<input aria-label="Fehlendes Wort" aria-describedby="review-tip" value={word}
            autoComplete="off" spellCheck={false} maxLength={32} readOnly={complete}
            onChange={event => { type(event.target.value); report(null) }}/>{after}
        </div>
        {!complete && <button className="primary" disabled={!word.trim()} type="submit">Kommentar prüfen</button>}
      </form>
      <div role="status" className={status ? 'feedback ' + (complete ? 'good' : 'review') : 'workshop-empty'}>
        {status === 'retry' && <p>Das passt noch nicht. {item.review.explain}</p>}
        {complete && <>
          <h3 className="row"><Check/>{status === 'credited' ? 'Übung fürs Tagesziel gezählt!' : 'Richtig! Heute schon gezählt.'}</h3>
          <p>{item.review.explain}</p>
        </>}
      </div>
      {!complete && <details><summary>Beispielkommentar anzeigen</summary>
        <p>{before}<strong>{item.review.answers[0]}</strong>{after}</p>
      </details>}
    </section>}
    <div className="workshop-footer row wrap between">
      <a className="text-button" href={'#lesson/' + lesson.id}><BookOpen/>Zur Lektion „{lesson.title}“</a>
      <button className={complete ? 'primary' : 'secondary'} onClick={next}>Nächste Aufgabe<ArrowRight/></button>
    </div>
  </>
}

export function Workshop({exercise}:{exercise?:string}) {
  const { now } = useStudy()
  const [index, choose] = useState(() => {
    const direct=challenges.findIndex(item => item.lesson===exercise)
    return direct>=0?direct:Math.max(0,challenges.findIndex(item => !credits.done(item, now)))
  })
  function open(i:number){
    choose(i)
    history.replaceState(history.state,'','#workshop/'+challenges[i].lesson)
  }
  const picker = useRef<HTMLSelectElement>(null)
  const completed = challenges.filter(item => credits.done(item, now))
  return <main className="narrow stack">
    <a className="text-button" href="#courses/code"><ChevronLeft/>Programmieren</a>
    <div className="workshop-heading row between wrap">
      <h1>Code-Werkstatt</h1>
      <strong>Heute {completed.length} von {challenges.length} gelöst</strong>
    </div>
    <p>Repariere den Code und ergänze den deutschen Review-Kommentar. Jede Aufgabe zählt einmal am Tag fürs Tagesziel.</p>
    <label className="workshop-picker">Aufgabe
      <select value={index} ref={picker} onChange={e => open(Number(e.target.value))}>
        {challenges.map((item, i) => <option key={item.lesson} value={i}>
          {item.language} · {item.title}{completed.includes(item) ? ' (gelöst)' : ''}
        </option>)}
      </select>
    </label>
    <Exercise key={index} item={challenges[index]} next={() => {
      open((index + 1) % challenges.length)
      picker.current?.focus()
      window.scrollTo(0, 0)
    }}/>
  </main>
}
