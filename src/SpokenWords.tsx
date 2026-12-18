import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Captions, Check, Square, Trash2 } from 'lucide-react'
import { transcribeTake } from './talkSpeech'
import { spokenMatch, type SpokenDifference } from './spokenMatch'
import './spokenWords.css'

interface Props {
  take: string
  expected?: string
  visible: boolean
  onInsert?: (text: string) => void
}

function Difference({ part }: { part: SpokenDifference }) {
  const { expected, heard, before, after } = part
  return <li>
    {(before || after) && <small>{before ? 'Nach „' + before + '“' : 'Vor „' + after + '“'}</small>}
    <dl>
      <dt>Vorbild</dt><dd>{expected || <em>Kein Wort an dieser Stelle</em>}</dd>
      <dt>Erkannt</dt><dd>{heard || <em>Kein Wort erkannt</em>}</dd>
    </dl>
  </li>
}

function Comparison({ parts }: { parts: SpokenDifference[] }) {
  if (!parts.length) return <p>Keine auffälligen Wortunterschiede.</p>
  return <>
    <strong>Zum Nachhören</strong>
    <p>Hör dir diese Stellen noch einmal an. Wo hörst du tatsächlich einen Unterschied?</p>
    <ul>{parts.slice(0, 3).map((part, i) => <Difference key={i} part={part}/>)}</ul>
    {parts.length > 3 && <details>
      <summary>Weitere Stellen ({parts.length - 3})</summary>
      <ul>{parts.slice(3).map((part, i) => <Difference key={i} part={part}/>)}</ul>
    </details>}
  </>
}

function Recognition({ take, expected, visible, onInsert }: Props) {
  const active = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const privacy = useId()
  const limit = useId()
  const tooLong = text.length > 700
  const parts = useMemo(() => spokenMatch(expected, text, visible), [expected, text, visible])

  function stop() {
    const request = active.current
    active.current = null
    request?.abort()
  }

  useLayoutEffect(() => {
    function clear() {
      stop()
      setBusy(false)
      setText('')
      setStatus('')
      setError('')
    }
    window.addEventListener('pagehide', clear)
    return () => {
      window.removeEventListener('pagehide', clear)
      stop()
    }
  }, [])

  async function recognize() {
    if (active.current || text) return
    const request = new AbortController()
    active.current = request
    setError('')
    setBusy(true)
    setStatus('Whisper erkennt deine Wörter …')
    try {
      const result = await transcribeTake(take, request.signal, (part, total) => {
        if (active.current === request && total > 1) setStatus('Abschnitt ' + part + ' von ' + total + ' …')
      })
      if (active.current !== request) return
      setText(result)
      setStatus('Der erkannte Wortlaut steht unten.')
    } catch (reason) {
      if (active.current !== request) return
      setStatus('')
      setError(reason instanceof Error ? reason.message : 'Erkennung fehlgeschlagen. Versuche es bitte erneut.')
    } finally {
      if (active.current === request) {
        active.current = null
        setBusy(false)
      }
    }
  }

  function act() {
    if (busy) {
      stop()
      setBusy(false)
      setStatus('Erkennung abgebrochen.')
    } else if (text) {
      setText('')
      setStatus('Text verworfen. Die Aufnahme ist noch da.')
    } else {
      void recognize()
    }
  }

  return <div className="spoken-words" role="group" aria-label="Lokale Spracherkennung">
    <strong>Was hat Whisper verstanden?</strong>
    <small id={privacy}>Erst auf Klick geht deine Aufnahme an Whisper auf diesem Gerät (127.0.0.1).
      Kein Audio geht an Codex oder in die Cloud.</small>
    <div className="row wrap">
      <button type="button" className="secondary" onClick={act} aria-describedby={privacy}
        onKeyDown={e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()}}>
        {busy ? <><Square/>Erkennung abbrechen</> :
          text ? <><Trash2/>Text verwerfen</> : <><Captions/>Lokal erkennen</>}
      </button>
      <small role="status">{status}</small>
    </div>
    {error && <p className="warning" role="alert">{error}</p>}
    {text && <>
      <div className="spoken-words-transcript">
        <strong>Erkannter Wortlaut</strong>
        <p>{text}</p>
      </div>
      {onInsert && <div>
        <button type="button" className="secondary" disabled={tooLong} aria-describedby={tooLong ? limit : undefined}
          onClick={() => { if (!tooLong) onInsert(text) }}><Check/>Als Antwort übernehmen</button>
        {tooLong && <p id={limit}>Deine Antwort darf höchstens 700 Zeichen haben. Nimm eine kürzere Fassung auf.</p>}
      </div>}
      <small>Whisper kann Wörter verwechseln oder auslassen. Deine Aussprache wird hier nicht bewertet.</small>
      {parts && <Comparison parts={parts}/>}
    </>}
  </div>
}

// Each object URL owns a short-lived view. Never render the preceding take's words.
export default function SpokenWords(props: Props) {
  return <Recognition key={props.take} {...props}/>
}
