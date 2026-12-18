import test from 'node:test'
import assert from 'node:assert/strict'
import { creditJs, draftFor, jsPrompt, noteProblem, updateJs, wordCount } from '../src/jsPractice'
import { jsLimits, type JsDraft, type JsTask } from '../src/jsTypes'
import { decode, initial, localDay, type State } from '../src/learning'

const task:JsTask={
  id:'porto',entry:'porto',title:'Versandkosten',skill:'Standardwerte',
  mission:'Erhalte einen Preis von null Euro.',
  starter:'function porto(preis) { return preis || 5 }',
  solution:'function porto(preis) { return preis ?? 5 }',
  hint:'Prüfe, wie null ausgewertet wird.',why:'Ein kostenloser Versand ist ein gültiger Preis.',
  cases:[{label:'kostenlos',input:0,expected:0}],
  language:{
    sentence:'Bitte prüfe, ___ der Versand kostenlos ist.',answers:['ob'],cue:'Formuliere eine indirekte Frage.',
    why:'„Ob“ leitet eine indirekte Entscheidungsfrage ein.',
    task:'Erkläre dem Team die Änderung und beschreibe den Test.',
    starter:'Bisher hat die Kasse',
    model:'Bei einem Preis von null Euro berechnete die Kasse fünf Euro. Der neue Test schließt das aus.',
    checklist:['Ich erkläre den Fehler.','Ich nenne den Testfall.'],
  },
}
const note='Die Kasse berechnete bisher Versandkosten, obwohl der Preis schon auf null stand.'
const valid:JsDraft={source:task.solution,note,gap:'ob'}
const today=new Date(2028,1,29,23,59)
const tomorrow=new Date(2028,2,1,0,1)
const read=(s:State)=>draftFor(s,task)
const load=(value:unknown)=>decode(JSON.stringify(value))
const state=(patch:Partial<JsDraft>={}):State=>({...initial(),javascript:{[task.id]:{...valid,...patch}}})
const both=[true,true]

test('old backups use the starter and partial cloze, note and source edits survive reload',()=>{
  const old=load(initial())
  const empty=read(old)
  assert.deepEqual(empty,{source:task.starter,note:'',gap:''})
  assert.equal(read(old),empty)
  const part=updateJs(old,task,empty,{gap:'ö',note:'Eine Änderung …\nGrüße 🎧'})
  const edited=updateJs(part,task,read(part),{source:'// Entwurf\r\n'+task.starter})
  assert.deepEqual(read(edited),{source:'// Entwurf\n'+task.starter,note:'Eine Änderung …\nGrüße 🎧',gap:'ö'})
  assert.deepEqual(load(edited),edited)
  assert.deepEqual(read(part),{...read(edited),source:task.starter})
  assert.equal(read(old),empty)
  assert.deepEqual(edited.days,{})
  assert.equal(updateJs(edited,task,read(edited),{source:read(edited).source}),edited)
  const second={...task,id:'rabatt' as const,starter:'// Zweite Aufgabe'}
  const changed=updateJs(edited,second,draftFor(edited,second),{gap:'erst'})
  assert.equal(read(changed),read(edited))
  assert.deepEqual(draftFor(changed,second),{source:second.starter,note:'',gap:'erst'})
})

test('stale events cannot overwrite a new attempt or grant credit for a previous revision',()=>{
  const old=initial()
  const ready=updateJs(old,task,read(old),valid)
  assert.equal(updateJs(ready,task,read(old),{note:'Zu spät'}),ready)
  for(const patch of [{source:task.starter},{gap:'falsch'},{note:'Ein neuer Entwurf'}]){
    const changed=updateJs(ready,task,read(ready),patch)
    assert.equal(updateJs(changed,task,read(ready),{note:'veraltet'}),changed)
    assert.equal(creditJs(changed,task,read(ready),true,both,today),changed)
  }
  const restored=load(ready)
  assert.equal(creditJs(restored,task,read(ready),true,both,today),restored)
})

test('all fields enforce inclusive limits, invalid edits are atomic, and imports reject malformed entries',()=>{
  for(const field of ['source','note','gap'] as const){
    const max='ü'.repeat(jsLimits[field])
    const first=state()
    const edited=updateJs(first,task,read(first),{[field]:max})
    assert.equal(read(load(edited))[field],max)
    assert.equal(updateJs(first,task,read(first),{gap:'neu',[field]:max+'!'}),first)
    assert.throws(()=>load(state({[field]:max+'!'})))
  }
  for(const patch of [{source:null},{note:2},{gap:undefined},{day:'2027-02-29'},{passed:true},{results:[]}]){
    assert.throws(()=>load({...initial(),javascript:{[task.id]:{...valid,...patch}}}))
  }
  assert.throws(()=>load({...initial(),javascript:{unknown:valid}}))
})

test('the team note needs twelve words and a personal revision of the starter or model',()=>{
  assert.equal(wordCount('„Grüße aus Köln!“ E-Mail und Team-Chat, geht’s? 23 %'.normalize('NFD')),7)
  assert.equal(wordCount(note),12)
  assert.equal(noteProblem(task,note),'')
  assert.ok(noteProblem(task,note.replace(' schon','')))
  assert.ok(noteProblem(task,'1234 !!! 🎧'))
  assert.ok(noteProblem(task,task.language.starter))
  assert.ok(noteProblem(task,task.language.model))
  assert.ok(noteProblem(task,task.language.model.toLocaleUpperCase('de').replaceAll(' ','  ')+'!'))
  const longStarter={...task,language:{...task.language,starter:note}}
  assert.ok(noteProblem(longStarter,note))
})

test('credit requires passing current tests, a correct cloze, an original note and both checks',()=>{
  const ready=state()
  assert.equal(creditJs(ready,task,read(ready),false,both,today),ready)
  for(const checks of [[],[true],[false,true],[true,false],[true,true,true]]){
    assert.equal(creditJs(ready,task,read(ready),true,checks,today),ready)
  }
  for(const patch of [{gap:''},{gap:'obwohl'},{note:''},{note:'Das ist die Lösung.'},{note:task.language.model}]){
    const current=state(patch)
    assert.equal(creditJs(current,task,read(current),true,both,today),current)
  }
  const variant=state({gap:'  Ob  '})
  const graded=creditJs(variant,task,read(variant),true,both,today)
  assert.equal(read(graded).day,localDay(today))
  assert.deepEqual(load(graded),graded)
  assert.deepEqual(read(variant),{...valid,gap:'  Ob  '})
})

test('code and note revisions retain previous credit and each task counts once per local day',()=>{
  const start=state()
  const graded=creditJs(start,task,read(start),true,both,today)
  const edited=updateJs(graded,task,read(graded),{source:task.solution+'\n',note:note+' Bitte testen.'})
  assert.equal(read(edited).day,localDay(today))
  assert.equal(creditJs(edited,task,read(edited),true,both,today),edited)
  const other={...task,id:'doppelt' as const}
  const next=updateJs(edited,other,draftFor(edited,other),valid)
  const second=creditJs(next,other,draftFor(next,other),true,both,today)
  assert.deepEqual(second.days,{[localDay(today)]:2})
  const restored=load(second)
  assert.equal(creditJs(restored,task,read(restored),false,both,tomorrow),restored)
  const again=creditJs(restored,task,read(restored),true,both,tomorrow)
  assert.deepEqual(again.days,{[localDay(today)]:2,[localDay(tomorrow)]:1})
  assert.equal(draftFor(again,other).day,localDay(today))
  assert.equal(read(again).day,localDay(tomorrow))
})

test('the optional tutor prompt includes only the selected task and current work within 5000 characters',()=>{
  const first=jsPrompt(task,draftFor(initial(),task))
  for(const text of [task.mission,task.language.task,task.starter])assert.ok(first.includes(text))
  for(const text of [task.solution,task.language.model,task.hint,task.why,'Meine Nachricht\n'])assert.ok(!first.includes(text))
  const full={source:'x'.repeat(jsLimits.source),note:'ü'.repeat(jsLimits.note),gap:'private answer'}
  const prompt=jsPrompt({...task,mission:'🎧'.repeat(3000)},full)
  assert.ok(prompt.length<=5000&&prompt.includes(full.source)&&prompt.includes(full.note))
  assert.ok(!prompt.includes(full.gap))
  assert.doesNotMatch(prompt,/\p{Cs}/u)
})
