import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, Eye, Scissors, Undo2, X } from 'lucide-react'
import { trackKeys, tracks } from './content'
import { cleanDraft, gapParts } from './ownLogic'
import { GermanKeys } from './GermanKeys'
import { ownLimits, type OwnDraft } from './ownTypes'
import { ownRange, ownSentences, ownWords, withExample, withGap } from './ownSelection'
import './ownEditor.css'

type Props={
  draft:OwnDraft
  change:(v:OwnDraft)=>void
  error:string
  save:()=>void
  cancel:()=>void
}
type Field='term'|'meaning'|'example'|'gap'
const fieldLabels={term:'Wort oder Ausdruck',meaning:'Bedeutung',example:'Beispielsatz',gap:'Lückentext'}

function WordPicker({sentence,gap,pick}:{sentence:string;gap:string;pick:(text:string)=>void}){
  const [multiple,toggle]=useState(false)
  const [anchor,start]=useState<number>()
  const [cursor,move]=useState(0)
  const [tooLong,warn]=useState(false)
  const instructions=useId()
  const words=ownWords(sentence)
  useEffect(()=>{
    // The gap can also be edited or cleared directly in its text field.
    start(undefined)
    warn(false)
  },[gap,sentence])
  if(!words.length)return null
  const chosen=new Set<number>()
  if(gap){
    for(let i=sentence.indexOf(gap);i>=0;i=sentence.indexOf(gap,i+gap.length)){
      words.forEach((word,n)=>{
        if(word.start>=i&&word.end<=i+gap.length)chosen.add(n)
      })
    }
  }
  function choose(index:number){
    if(multiple&&anchor===undefined){start(index);warn(false);move(index);return}
    const text=ownRange(sentence,anchor??index,index)
    if(!text){warn(true);return}
    warn(false)
    pick(text)
    start(undefined)
    move(index)
  }
  function navigate(e:KeyboardEvent<HTMLDivElement>){
    const last=words.length-1
    const next=e.key==='Home'?0:e.key==='End'?last:
      e.key==='ArrowRight'?(cursor+1)%words.length:e.key==='ArrowLeft'?(cursor+last)%words.length:undefined
    if(next===undefined)return
    e.preventDefault()
    e.currentTarget.querySelectorAll('button')[next]?.focus()
  }
  return <>
    <div className="own-pick-mode">
      <label className="row checkbox">
        <input type="checkbox" checked={multiple} onChange={event=>{
          toggle(event.target.checked);start(undefined);warn(false)
        }}/>
        Mehrere Wörter
      </label>
      <small id={instructions} role="status">{anchor!==undefined?'Wähle jetzt das letzte Wort.':
        multiple?'Wähle das erste und das letzte Wort.':'Wähle ein Wort für die Lücke.'}</small>
    </div>
    <div className="own-pick-words" role="toolbar" aria-label="Wörter im Beispielsatz"
      aria-describedby={instructions} onKeyDown={navigate}>
      {words.map((word,i)=><button type="button" key={word.start} aria-pressed={chosen.has(i)}
        className={anchor===i?'own-anchor':''} tabIndex={i===cursor?0:-1}
        onFocus={()=>move(i)} onClick={()=>choose(i)}>{word.text}</button>)}
    </div>
    {tooLong&&<small role="alert">Die Auswahl darf höchstens {ownLimits.gap} Zeichen lang sein.</small>}
  </>
}

type PickerProps={
  example:string
  gap:string
  pick:(value:string)=>void
  shorten:(value:string)=>void
  restore?:()=>void
}

function SentencePicker({example,gap,pick,shorten,restore}:PickerProps){
  const sentences=ownSentences(example)
  const [index,show]=useState(()=>Math.max(0,sentences.findIndex(s=>s.includes(gap))))
  const selected=index<sentences.length?index:0
  const sentence=sentences[selected]
  const box=useRef<HTMLDivElement>(null)
  const next=useRef<'shorten'|'restore'>(undefined)
  useLayoutEffect(()=>{
    if(!next.current)return
    const selector=next.current==='restore'?'select':'.own-pick-words [tabindex="0"]'
    const target=box.current?.querySelector<HTMLElement>(selector)??box.current?.querySelector('button')
    target?.focus()
    next.current=undefined
  },[example])
  if(!sentence)return null
  return <div className="own-pick" ref={box}>
    {sentences.length>1&&<div className="own-pick-sentences">
      <select aria-label="Satz auswählen" value={selected} onChange={e=>show(Number(e.target.value))}>
        {sentences.map((line,i)=><option value={i} key={i}>
          {i+1} von {sentences.length} · {line.length>70?line.slice(0,69)+'…':line}
        </option>)}
      </select>
      <button type="button" className="text-button" onClick={()=>{next.current='shorten';shorten(sentence)}}>
        <Scissors aria-hidden="true"/>Nur diesen Satz behalten
      </button>
    </div>}
    {restore&&<button type="button" className="text-button" onClick={()=>{next.current='restore';restore()}}>
      <Undo2 aria-hidden="true"/>Ganzen Text wiederherstellen
    </button>}
    <WordPicker key={selected+'-'+sentence} sentence={sentence} gap={gap} pick={pick}/>
  </div>
}

function Preview({draft}:{draft:OwnDraft}){
  const {term,meaning}=draft
  const parts=gapParts(cleanDraft(draft))
  const count=Math.max(0,parts.length-1)
  if(!term.trim()&&!meaning.trim()&&!count)return null
  return <div className="own-preview">
    <strong className="row">
      <Eye size={16} aria-hidden="true"/>
      {count?'Vorschau · '+(count===1?'Eine Lücke':count+' Lücken im Text'):'Vorschau · Karte ohne Lücke'}
    </strong>
    {count?<p lang="de">{parts.map((part,i)=><span key={i}>
      {i>0&&<span className="own-hidden-word" role="img" aria-label="Lücke">…</span>}{part}
    </span>)}</p>:<>
      <p>{term||'Wort oder Ausdruck'}</p>
      <small>{meaning||'Bedeutung'}</small>
    </>}
  </div>
}

export function OwnEditor({draft,change,error,save,cancel}:Props){
  const [field,focus]=useState<Field>('term')
  const [source,remember]=useState<{example:string;gap?:string}>()
  const keepTerm=useRef(!!draft.term.trim())
  const term=useRef<HTMLInputElement>(null)
  const meaning=useRef<HTMLTextAreaElement>(null)
  const example=useRef<HTMLTextAreaElement>(null)
  const gap=useRef<HTMLInputElement>(null)
  const warning=useRef<HTMLParagraphElement>(null)
  const id=useId()
  const hasExample=!!draft.example.trim()
  const invalid=!!draft.gap.trim()&&!draft.example.includes(draft.gap.trim())
  const fieldRefs={term,meaning,example,gap}
  const active=field==='gap'&&!hasExample?'term':field
  useEffect(()=>{
    if(error)warning.current?.scrollIntoView({block:'nearest'})
  },[error])
  function edit(key:Field,value:string){
    if(key==='term')keepTerm.current=!!value.trim()
    if(key==='example')remember(undefined)
    if(key==='gap'&&source)remember({example:source.example})
    change(key==='example'?withExample(draft,value):key==='gap'?withGap(draft,value,keepTerm.current):
      {...draft,[key]:value})
  }
  function shorten(value:string){
    remember({example:draft.example,gap:draft.gap})
    change(withExample(draft,value))
  }
  return <form className="own-editor" noValidate onSubmit={event=>{event.preventDefault();save()}}>
    <div className="own-top">
      <div className="own-field">
        <label htmlFor={id+'-term'}>Wort oder Ausdruck</label>
        <input id={id+'-term'} type="text" ref={term} required autoComplete="off" autoCapitalize="off"
          value={draft.term} maxLength={ownLimits.term} placeholder="z. B. sich erkundigen"
          onFocus={()=>focus('term')} onChange={e=>edit('term',e.target.value)}/>
      </div>
      <label>Lernpfad
        <select value={draft.track} onChange={e=>change({...draft,track:e.target.value as OwnDraft['track']})}>
          {trackKeys.map(t=><option key={t} value={t}>{tracks[t].title}</option>)}
        </select>
      </label>
    </div>
    <div className="own-field">
      <label htmlFor={id+'-meaning'}>Bedeutung</label>
      <textarea id={id+'-meaning'} ref={meaning} required rows={2} placeholder="Erklärung oder Übersetzung in deiner Sprache"
        value={draft.meaning} maxLength={ownLimits.meaning}
        onFocus={()=>focus('meaning')} onChange={e=>edit('meaning',e.target.value)}/>
    </div>
    <div className="own-field">
      <div className="row wrap between">
        <label htmlFor={id+'-example'}>Beispielsatz</label>
        <small>Optional · {draft.example.length}/{ownLimits.example}</small>
      </div>
      <textarea id={id+'-example'} ref={example} lang="de" rows={draft.example.length>120?3:2}
        placeholder="Sie erkundigt sich nach dem Preis." value={draft.example} maxLength={ownLimits.example}
        onFocus={()=>focus('example')} onChange={e=>edit('example',e.target.value)}/>
    </div>
    <div className="own-keys">
      <GermanKeys editor={fieldRefs[active]} change={value=>edit(active,value)}/>
      <small>Für „{fieldLabels[active]}“</small>
    </div>
    {hasExample&&<>
      <SentencePicker example={draft.example} gap={draft.gap.trim()}
        pick={value=>edit('gap',value)} shorten={shorten}
        restore={source?()=>{
          change(withExample({...draft,gap:source.gap??draft.gap},source.example))
          remember(undefined)
        }:undefined}/>
      <div className="own-field">
        <div className="row wrap between">
          <label htmlFor={id+'-gap'}>Lückentext</label>
          {draft.gap?<button className="text-button" type="button" onClick={()=>{
            edit('gap','')
            gap.current?.focus()
          }}>
            <X aria-hidden="true"/>Lücke entfernen
          </button>:<small>Optional</small>}
        </div>
        <input id={id+'-gap'} type="text" ref={gap} value={draft.gap} maxLength={ownLimits.gap}
          autoComplete="off" autoCapitalize="off" placeholder="Wortfolge aus dem Beispiel" aria-invalid={invalid}
          aria-describedby={id+'-hint'} onFocus={()=>focus('gap')} onChange={e=>edit('gap',e.target.value)}/>
        <small id={id+'-hint'}>{invalid?'Schreib die Wortfolge genau wie im Beispiel.':
          'Hier steht die Form aus dem Satz. Oben kannst du die Grundform eintragen.'}</small>
      </div>
    </>}
    <Preview draft={draft}/>
    {error&&<p ref={warning} className="warning" role="alert">{error}</p>}
    <div className="own-actions">
      <button type="button" className="text-button" onClick={cancel}>Abbrechen</button>
      <button type="submit" className="primary"><Check aria-hidden="true"/>Karte speichern</button>
    </div>
  </form>
}
