import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Mic, Pause, RotateCcw, Square, Timer, Trash2 } from 'lucide-react'
import { SentenceRecorder, type RecorderState } from './recorderLogic'
import { takeClock, takeSeconds } from './takeTime'
import './talkTake.css'

type Take = { url: string; seconds: number }
type Props = {
  kind: 'speech' | 'question'
  onTake: (take: Take | null) => void
  onBusy: (busy: boolean) => void
  blocked: boolean
}
type Phase = 'idle' | 'waiting' | 'recording' | 'finishing' | 'playing'
type Session = {
  recorder?: SentenceRecorder
  start?: number
  clock?: number
  timeout?: number
  seconds?: number
}

function clearClock(s: Session) {
  clearInterval(s.clock)
  clearTimeout(s.timeout)
}

function micProblem(error: string) {
  const reason = error.startsWith('Kein Mikrofonzugriff') ? 'Kein Mikrofonzugriff.' :
    error.startsWith('Kein Mikrofon gefunden') ? 'Kein Mikrofon gefunden.' :
    error.startsWith('Aufnahmen sind') ? 'Dieser Browser unterstützt keine Aufnahme.' :
    'Die Aufnahme wurde unterbrochen oder ist leer.'
  return reason + ' Prüfe dein Mikrofon oder deaktiviere „Mit Aufnahme“ und starte erneut.'
}

export function TalkTake(props: Props) {
  return <Attempt key={props.kind} {...props}/>
}

function Attempt({ kind, onTake, onBusy, blocked }: Props) {
  const speech = kind === 'speech'
  const limit = speech ? 180 : 45
  const privacy = useId()
  const [record, choose] = useState(false)
  const [take, show] = useState<Take | null>(null)
  const [seconds, tick] = useState(0)
  const [phase, display] = useState<Phase>('idle')
  const [error, warn] = useState('')
  // The committed recorder owns its URL until a replacement succeeds.
  const saved = useRef<{ take: Take; recorder?: SentenceRecorder } | null>(null)
  const current = useRef<Session | null>(null)
  const activity = useRef<Phase>('idle')
  const callbacks = useRef({ onBusy, onTake })
  const audio = useRef<HTMLAudioElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => { callbacks.current = { onBusy, onTake } }, [onBusy, onTake])

  function move(next: Phase) {
    const wasBusy = activity.current !== 'idle'
    activity.current = next
    display(next)
    if (wasBusy !== (next !== 'idle')) callbacks.current.onBusy(!wasBusy)
  }

  function releaseAttempt() {
    const s = current.current
    current.current = null
    if (!s) return
    clearClock(s)
    s.recorder?.dispose()
  }

  function cancel() {
    if (!current.current) return
    releaseAttempt()
    const previous = saved.current?.take
    show(previous ?? null)
    tick(previous?.seconds ?? 0)
    move('idle')
  }

  function discard(unmount = false) {
    releaseAttempt()
    const previous = saved.current
    saved.current = null
    audio.current?.pause()
    previous?.recorder?.dispose()
    if (unmount) return
    show(null)
    tick(0)
    warn('')
    move('idle')
    if (previous) callbacks.current.onTake(null)
  }

  function freeze(s: Session) {
    clearClock(s)
    s.seconds ??= takeSeconds(s.start!, performance.now(), limit, true)
    tick(s.seconds)
    return s.seconds
  }

  function complete(s: Session) {
    if (current.current !== s) return
    const result = { url: s.recorder?.recordingUrl ?? '', seconds: freeze(s) }
    current.current = null
    saved.current?.recorder?.dispose()
    saved.current = { take: result, recorder: s.recorder }
    show(result)
    move('idle')
    callbacks.current.onTake(result)
  }

  function stop() {
    const s = current.current
    if (!s || activity.current !== 'recording') return
    if (s.recorder) s.recorder.stop()
    else complete(s)
  }

  function begin(s: Session) {
    s.start = performance.now()
    move('recording')
    s.clock = window.setInterval(() => {
      if (current.current === s && activity.current === 'recording') {
        tick(takeSeconds(s.start!, performance.now(), limit))
      }
    }, 250)
    // The recorder owns its own hard stop. Only an unrecorded attempt needs
    // a separate deadline, starting immediately instead of after permission.
    if (!s.recorder) s.timeout = window.setTimeout(() => {
      if (current.current === s) stop()
    }, limit * 1000)
  }

  function capture(s: Session, state: RecorderState) {
    if (current.current !== s) return
    if (state.phase === 'waiting') move('waiting')
    if (state.phase === 'recording') begin(s)
    if (state.phase === 'finishing') {
      freeze(s)
      move('finishing')
    }
    if (state.phase === 'idle') {
      if (!state.error && state.hasTake && activity.current === 'finishing') complete(s)
      else {
        cancel()
        warn(micProblem(state.error))
      }
    }
  }

  function start() {
    if (blocked || activity.current !== 'idle' || document.hidden) return
    audio.current?.pause()
    show(null)
    tick(0)
    warn('')
    const s: Session = {}
    current.current = s
    if (!record) return begin(s)
    s.recorder = new SentenceRecorder(state => capture(s, state), undefined, limit * 1000)
    void s.recorder.record()
  }

  function pause() {
    audio.current?.pause()
    if (activity.current === 'playing') move('idle')
  }

  useLayoutEffect(() => {
    function hide() { discard() }
    function visibility() {
      if (!document.hidden) return
      if (activity.current === 'waiting') cancel()
      else if (activity.current === 'recording') stop()
      else if (activity.current === 'playing') pause()
    }
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', visibility)
      discard(true)
    }
  }, [])
  useLayoutEffect(() => {
    if (blocked) pause()
  }, [blocked])
  useLayoutEffect(() => {
    const player = audio.current
    if (!player) return
    player.disableRemotePlayback = true
    return () => player.pause()
  }, [take])

  const idle = phase === 'idle'
  const speaking = phase === 'recording'
  const waiting = phase === 'waiting'
  const finishing = phase === 'finishing'
  const playing = phase === 'playing'
  const message = waiting ? 'Erlaube den Mikrofonzugriff im Browser.' :
    finishing ? 'Die Aufnahme wird vorbereitet …' : playing ? 'Deine Aufnahme läuft.' :
    speaking ? speech && seconds >= 120 ? 'Zwei Minuten erreicht. Komm zum Schluss.' : 'Sprich jetzt.' :
    take ? 'Erst wenn du den neuen Versuch beendest, ersetzt er den bisherigen.' :
    speech ? 'Sprich etwa zwei Minuten. Nach drei Minuten endet der Vortrag.' :
    'Du hast höchstens 45 Sekunden für deine Antwort.'

  function abortAttempt() {
    cancel()
    action.current?.focus()
  }

  function remove() {
    if (blocked || current.current || saved.current?.take !== take) return
    discard()
    action.current?.focus()
  }

  function preview(player: HTMLAudioElement) {
    return player === audio.current && !current.current && saved.current?.take === take
  }

  return <div className="talk-take stack soft" role="group" aria-label={speech ? 'Vortrag' : 'Antwort'}>
    <div className="row wrap between">
      <span className="take-clock" role="timer" aria-label={seconds + ' von ' + limit + ' Sekunden'}>
        {record && speaking ? <Mic/> : <Timer/>}
        <strong>{takeClock(seconds)}</strong> / {takeClock(limit)}
      </span>
      <label className="row checkbox">
        <input type="checkbox" checked={record} disabled={!idle || blocked} aria-describedby={privacy}
          onChange={event => { choose(event.target.checked); warn('') }}/>
        Mit Aufnahme
      </label>
    </div>
    <p role="status">{message}</p>
    {take?.url && <audio key={take.url} ref={audio} src={take.url} controls preload="metadata"
      controlsList="nodownload noremoteplayback" inert={blocked} aria-disabled={blocked}
      aria-label={speech ? 'Eigener Vortrag' : 'Eigene Antwort'}
      onPlay={event => {
        const player = event.currentTarget
        if (blocked || document.hidden || !preview(player)) {
          player.pause()
        } else if (!player.paused) move('playing')
      }}
      onPause={event => {
        if (preview(event.currentTarget) && event.currentTarget.paused && activity.current === 'playing') move('idle')
      }}
      onEnded={event => { if (event.currentTarget.ended && preview(event.currentTarget)) pause() }}
      onError={event => {
        if (!preview(event.currentTarget)) return
        pause()
        warn('Die Aufnahme lässt sich nicht abspielen. Du kannst deinen Versuch wiederholen.')
      }}/>}
    <div className="row wrap">
      <button ref={action} type="button" className="primary" disabled={idle && blocked} aria-disabled={finishing || (idle && blocked)}
        onKeyDown={event => { if (event.key === 'Enter' && event.repeat) event.preventDefault() }}
        onClick={() => waiting ? abortAttempt() : speaking ? stop() : playing ? pause() : start()}>
        {waiting || speaking ? <Square/> : playing ? <Pause/> : take ? <RotateCcw/> : record ? <Mic/> : <Timer/>}
        {waiting ? 'Abbrechen' : speaking ? 'Beenden' : finishing ? 'Einen Moment …' :
          playing ? 'Wiedergabe pausieren' : take ? 'Wiederholen' : speech ? 'Vortrag starten' : 'Antwort starten'}
      </button>
      {speaking && <button type="button" className="text-button" onClick={abortAttempt}>Abbrechen</button>}
      {take && <button type="button" className="text-button" disabled={blocked} onClick={remove}><Trash2/>Löschen</button>}
    </div>
    {error && <p className="warning" role="alert">{error}</p>}
    <small id={privacy}>Ohne Häkchen läuft nur die Uhr. Beim Verlassen der Übung wird die Aufnahme verworfen.</small>
  </div>
}
