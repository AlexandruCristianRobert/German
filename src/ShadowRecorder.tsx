import { useCourseGuard } from './CourseNext'
import { useEffect, useRef, useState } from 'react'
import { AudioLines, Mic, Play, RotateCcw, Square, Trash2 } from 'lucide-react'
import { initialRecorder, SentenceRecorder } from './recorderLogic'

interface Props {
  model: string
  conversation?: boolean
  hideModel?: boolean
  onTake?: (hasTake:boolean)=>void
  speed: number
  busy: boolean
  stop: () => void
  onBusy: (active: boolean) => void
}

export function ShadowRecorder({ model, speed, busy, stop, onBusy, conversation, hideModel, onTake }: Props) {
  const [{ phase, hasTake, error }, update] = useState(initialRecorder)
  useCourseGuard(()=>phase==='idle'&&(!hasTake||confirm('Deine Aufnahme geht verloren. Fortfahren?')))
  const [seconds, tick] = useState(0)
  const recorder = useRef<SentenceRecorder | null>(null)
  const notify = useRef(onBusy)
  const action = useRef<HTMLButtonElement>(null)
  useEffect(() => { onTake?.(hasTake) }, [hasTake,onTake])
  useEffect(() => { notify.current = onBusy }, [onBusy])

  useEffect(() => {
    let active = false
    const controller = new SentenceRecorder(state => {
      update(state)
      if (active !== (state.phase !== 'idle')) {
        active = state.phase !== 'idle'
        notify.current(active)
      }
    })
    recorder.current = controller
    function onHide() { controller.discard() }
    function onVisibility() { if (document.hidden) controller.stop() }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onHide)
      recorder.current = null
      controller.dispose()
      if (active) notify.current(false)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'recording') return
    const timer = setInterval(() => tick(n => Math.min(30, n + 1)), 1000)
    return () => clearInterval(timer)
  }, [phase])

  function start(mode: 'record' | 'own' | 'compare') {
    if (busy) stop()
    action.current?.focus({ preventScroll: true })
    if (mode === 'record') {
      tick(0)
      void recorder.current?.record()
    } else {
      recorder.current?.play(mode === 'compare' ? model : undefined, speed)
    }
  }

  const idle = phase === 'idle'
  const label = phase === 'waiting' ? 'Anfrage abbrechen' :
    phase === 'recording' ? 'Aufnahme stoppen' :
    phase === 'finishing' ? 'Aufnahme wird vorbereitet …' :
    !idle ? 'Wiedergabe stoppen' : hasTake ? 'Eigene Aufnahme anhören' : 'Aufnehmen'
  const status = phase === 'waiting' ? 'Erlaube den Mikrofonzugriff im Browser.' :
    phase === 'recording' ? 'Sprich jetzt.' :
    phase === 'model' ? 'Vorbild läuft …' :
    phase === 'own' ? 'Deine Aufnahme läuft …' :
    phase === 'finishing' ? 'Einen Moment bitte …' :
    hasTake ? (hideModel?'Hör dir deine Antwort an.':'Hör dir beide Fassungen an. Wo setzt du die Pausen?') :
    conversation?'Sprich deine Antwort frei.':'Sprich den Satz selbst nach.'

  return <div className="shadow-recorder stack soft" role="group" aria-label="Eigene Aufnahme">
    <div className="row wrap">
      <span role="status"><strong>{status}</strong></span>
      {phase === 'recording' && <span>{seconds} / 30 s</span>}
    </div>
    <div className="row wrap">
      <button ref={action} type="button" className={idle ? 'secondary' : 'primary'} disabled={phase === 'finishing'}
        onClick={() => idle ? start(hasTake ? 'own' : 'record') : recorder.current?.stop()}>
        {!idle ? <Square/> : hasTake ? <Play/> : <Mic/>}{label}
      </button>
      {idle && hasTake && <>
        {!hideModel&&<button type="button" className="primary" onClick={() => start('compare')}><AudioLines/>Vorbild und Aufnahme</button>}
        <button type="button" className="text-button" onClick={() => start('record')}><RotateCcw/>Neu aufnehmen</button>
        <button type="button" className="text-button" onClick={() => {
          recorder.current?.discard()
          action.current?.focus()
        }}><Trash2/>Aufnahme verwerfen</button>
      </>}
    </div>
    {error && <p role="alert" className="warning">{error}</p>}
    <small>Freiwillig, höchstens 30 Sekunden. Deine Aufnahme bleibt in diesem Tab.{conversation?' Sie wird beim nächsten Gesprächsschritt verworfen.':''}</small>
  </div>
}
