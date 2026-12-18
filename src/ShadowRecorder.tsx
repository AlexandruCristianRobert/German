import { useCourseGuard } from './CourseNext'
import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react'
import { AudioLines, Mic, Play, RotateCcw, Square, Trash2 } from 'lucide-react'
import { initialRecorder, SentenceRecorder } from './recorderLogic'

const RhythmPanel=lazy(()=>import('./RhythmPanel').catch(()=>({
  default:()=> <small role="alert">Der Vergleich konnte nicht geladen werden. Du kannst deine Aufnahme weiter anhören.</small>
})))

interface Props {
  expected?:string
  visible?:boolean
  current?:boolean
  onInsert?:(text:string)=>void
  model: string
  conversation?: boolean
  hideModel?: boolean
  onTake?: (hasTake:boolean)=>void
  speed: number
  busy: boolean
  stop: () => void
  onBusy: (active: boolean) => void
}

export function ShadowRecorder({ model, speed, busy, stop, onBusy, conversation, hideModel, onTake, expected, visible=true, current=true, onInsert }: Props) {
  const [{ phase, hasTake, error }, update] = useState(initialRecorder)
  useCourseGuard(()=>phase==='idle'&&(!hasTake||confirm('Deine Aufnahme geht verloren. Fortfahren?')))
  const [seconds, tick] = useState(0)
  const [take,url]=useState('')
  const [inspect,open]=useState(false)
  const panel=useId()
  const recorder = useRef<SentenceRecorder | null>(null)
  const previous = useRef('')
  const notify = useRef(onBusy)
  const action = useRef<HTMLButtonElement>(null)
  useEffect(() => { onTake?.(hasTake) }, [hasTake,onTake])
  useEffect(() => { notify.current = onBusy }, [onBusy])

  useEffect(() => {
    let active = false
    const controller = new SentenceRecorder(state => {
      update(state)
      url(controller.recordingUrl)
      if(previous.current!==controller.recordingUrl)open(false)
      previous.current=controller.recordingUrl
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
      <button ref={action} type="button" className={idle ? 'secondary' : 'primary'} aria-disabled={phase === 'finishing'}
        onKeyDown={e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()}}
        onClick={() => idle ? start(hasTake ? 'own' : 'record') : recorder.current?.stop()}>
        {!idle ? <Square/> : hasTake ? <Play/> : <Mic/>}{label}
      </button>
      {idle && hasTake && <>
        {!hideModel&&<button type="button" className="primary" onClick={() => start('compare')}><AudioLines/>Vorbild und Aufnahme</button>}
        <button type="button" className="secondary" aria-expanded={inspect} aria-controls={panel}
          onClick={()=>{if(busy)stop();open(!inspect)}}><AudioLines/>{inspect?'Vergleich schließen':'Aufnahme auswerten'}</button>
        <button type="button" className="text-button" onClick={() => start('record')}><RotateCcw/>Neu aufnehmen</button>
        <button type="button" className="text-button" onClick={() => {
          recorder.current?.discard()
          action.current?.focus()
        }}><Trash2/>Aufnahme verwerfen</button>
      </>}
    </div>
    {error && <p role="alert" className="warning">{error}</p>}
    {take&&<div id={panel} hidden={!inspect||phase==='recording'||phase==='waiting'||phase==='finishing'}>
      {inspect&&current&&<Suspense fallback={<p role="status">Vergleich wird geladen …</p>}>
        <RhythmPanel key={take} take={take} model={hideModel?undefined:model} active={idle&&!busy}
          expected={expected} visible={visible} onInsert={onInsert}/>
      </Suspense>}
    </div>}
    <small>Freiwillig, höchstens 30 Sekunden. {import.meta.env.DEV?'Die Aufnahme bleibt auf diesem Gerät.':'Die Aufnahme bleibt in diesem Tab.'}{conversation?' Sie wird beim nächsten Gesprächsschritt verworfen.':''}</small>
  </div>
}
