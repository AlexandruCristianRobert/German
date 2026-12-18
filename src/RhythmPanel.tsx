import { lazy, Suspense, useId, useState } from 'react'
import { AudioLines, Play, RotateCcw, Square } from 'lucide-react'
import { useRhythm } from './useRhythm'
import type { Timing } from './rhythm'
import { localTutor } from './ui'
import './rhythm.css'

declare const __LOCAL_SPEECH__:boolean
const SpokenWords=import.meta.env.DEV&&__LOCAL_SPEECH__?lazy(()=>import('./SpokenWords').catch(()=>({
  default:()=> <small role="alert">Die Spracherkennung konnte nicht geladen werden. Deine Aufnahme bleibt verfügbar.</small>
}))):null

type Side='own'|'reference'
type Range={start:number;end:number}
type Props={
  take:string
  model?:string
  active:boolean
  expected?:string
  visible:boolean
  onInsert?:(text:string)=>void
}

const seconds=(n:number)=>n.toLocaleString('de',{minimumFractionDigits:1,maximumFractionDigits:2})+' s'
const span=(t:Range)=>t.end-t.start
const titles={own:'Deine Stimme',reference:'Vorbild'}
const round=(n:number)=>Math.round(n*100)/100

function Wave({timing,range}:{timing:Timing;range:Range}){
  const pos=(seconds:number)=>1000*seconds/timing.duration
  return <svg className="timing-wave" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true">
    <rect x={pos(range.start)} width={pos(span(range))} height="80" fill="currentColor" opacity=".1"/>
    {timing.pauses.map(p=><rect key={p.start} x={pos(p.start)} width={pos(span(p))} height="80" fill="#ffdd91"/>)}
    {timing.peaks.map((val,i)=>{
      const h=1.5+70*Math.sqrt(val)
      const t=timing.duration*(i+.5)/timing.peaks.length
      return <rect key={i} x={i*10+1.5} y={(80-h)/2} height={h} width="7" rx="3"
        fill="currentColor" opacity={t>=range.start&&t<=range.end?1:.32}/>
    })}
    {[range.start,range.end].map((t,i)=><rect key={i} x={Math.min(995,Math.max(0,pos(t)-2.5))} height="80" width="5" fill="currentColor"/>)}
  </svg>
}

type TrackProps={
  timing:Timing
  side:Side
  active:boolean
  audio:ReturnType<typeof useRhythm>
}

function Track({timing,side,active,audio}:TrackProps){
  const {duration,pauses,quiet}=timing
  const label=titles[side]
  const playing=audio.playing===side
  const whole={start:0,end:round(duration)}
  const [cut,select]=useState<Range>()
  const range=cut??whole
  const heading=useId()
  const details=useId()
  const [adjusting,toggle]=useState(false)
  function change(part?:Range){
    audio.stop()
    select(part)
  }
  function play(){
    if(playing)audio.stop()
    else if(cut)audio.play(side,cut.start,Math.min(duration,cut.end))
    else audio.play(side)
  }
  return <div className={'timing-track '+side} role="group" aria-labelledby={heading}>
    <div className="row wrap between">
      <strong id={heading}>{label}</strong>
      {!quiet&&<span>{seconds(span(timing))} · {pauses.length} {pauses.length===1?'Pause':'Pausen'}</span>}
    </div>
    {quiet?<small>Für einen Vergleich ist das Signal zu kurz oder zu leise.</small>:<>
      <Wave timing={timing} range={range}/>
      <div className="row between timing-axis"><small>0 s</small>
        <small>{cut?'Auswahl '+seconds(span(cut)):'Gesamt '+seconds(duration)}</small>
      </div>
      <div className="row wrap between timing-controls">
        <button type="button" className="secondary" disabled={!active} onClick={play}
          aria-label={label+(playing?' stoppen':cut?' · Auswahl anhören':' abspielen')}>
          {playing?<><Square/>Stopp</>:<><Play/>{cut?'Auswahl anhören':'Abspielen'}</>}
        </button>
        <button type="button" className="text-button" aria-expanded={adjusting} aria-controls={details}
          onClick={()=>toggle(!adjusting)}>{adjusting?'Ausschnitt schließen':'Ausschnitt wählen'}</button>
      </div>
      <div hidden={!adjusting} id={details} className="timing-trim">
        <label><span className="row between">Anfang <strong>{seconds(range.start)}</strong></span>
          <input type="range" min="0" max={round(range.end-.15)} step=".01" value={range.start}
            aria-label={label+' · Anfang'} aria-valuetext={seconds(range.start)}
            onChange={e=>change({...range,start:e.target.valueAsNumber})}/>
        </label>
        <label><span className="row between">Ende <strong>{seconds(range.end)}</strong></span>
          <input type="range" min={round(range.start+.15)} max={whole.end} step=".01" value={range.end}
            aria-label={label+' · Ende'} aria-valuetext={seconds(range.end)}
            onChange={e=>change({...range,end:e.target.valueAsNumber})}/>
        </label>
        <div className="row wrap">
          <button type="button" className="text-button" onClick={()=>change({
            start:Math.max(0,round(timing.start-.08)),end:Math.min(whole.end,round(timing.end+.08))
          })}>Randstille kürzen</button>
          <button type="button" className="text-button" disabled={!cut} onClick={()=>change()}><RotateCcw/>Ganze Aufnahme</button>
        </div>
      </div>
      {!!pauses.length&&<details className="timing-pauses">
        <summary>Pausen im Zusammenhang</summary>
        <p>Wähle die Stelle aus und hör sie mit den Lauten davor und danach an.</p>
        <div className="row wrap">
          {pauses.map((p,i)=><button type="button" key={p.start} className="secondary" disabled={!active}
            onClick={()=>{
              const start=Math.max(0,round(p.start-.8)),end=Math.min(whole.end,round(p.end+.8))
              select({start,end})
              audio.play(side,start,Math.min(duration,end))
            }}> <Play/>Pause {i+1} ab {seconds(p.start)} · {seconds(span(p))}</button>)}
        </div>
      </details>}
    </>}
  </div>
}

function Reflection({own,reference}:{own:Timing;reference:Timing}){
  const delta=span(own)-span(reference)
  const more=own.pauses.length-reference.pauses.length
  const direction=Math.abs(delta)<.25?'Beide Fassungen dauern ungefähr gleich lang.':
    'Deine Fassung ist etwa '+seconds(Math.abs(delta))+(delta>0?' länger.':' kürzer.')
  return <p className="timing-tip">{direction} {more>0?
    'Hör in eine deiner Pausen hinein. Passt sie zum Sinn des Satzes?':
    more<0?'Hör dir eine Pause im Vorbild an. Welche Wörter gehören zusammen?':
    'Achte beim nächsten Versuch darauf, welches Wort du besonders betonst.'}</p>
}

export default function RhythmPanel({take,model,active,expected,visible,onInsert}:Props){
  const audio=useRhythm({model,take,active})
  const {own,reference,error}=audio
  return <div className="timing-panel stack">
    <h3 className="row"><AudioLines size={20}/>Sprechdauer und Pausen</h3>
    <p>Hör im Originaltempo auf kurze Unterbrechungen. Gelb markiert mögliche Pausen ab 0,32 Sekunden.</p>
    {!own&&!error&&<p role="status">Die Aufnahme wird im Browser ausgewertet …</p>}
    {error&&<p className="warning" role="alert">{error}</p>}
    {own&&<Track side="own" timing={own} active={active} audio={audio}/>}
    {reference&&model&&<Track side="reference" timing={reference} active={active} audio={audio}/>}
    {own&&model&&reference&&!own.quiet&&!reference.quiet&&expected&&<Reflection own={own} reference={reference}/>}
    {own&&<small>Die geschätzte Sprechdauer lässt Stille am Anfang und Ende aus. Jede Grafik zeigt eine ganze Aufnahme. Hintergrundgeräusche können das Ergebnis verändern. Die Aussprache beurteilst du selbst.</small>}
    {localTutor&&SpokenWords&&<Suspense fallback={<small>Lade die Spracherkennung …</small>}>
      <SpokenWords take={take} expected={expected} visible={visible} onInsert={onInsert}/>
    </Suspense>}
  </div>
}
