import assert from 'node:assert/strict'
import test from 'node:test'
import { gitTasks } from '../src/content/git'
import { broadcasts } from '../src/content/radio'
import { dialogs } from '../src/content/dialogs'
import { prepareDialog, takeDialog } from '../src/dialogBridge'
import { gitPrompt } from '../src/gitPractice'
import { radioPrompt } from '../src/radioPractice'
import { noteOriginal } from '../src/noteOriginal'

const first='Das Treffen ist morgen.'
const last='Leider kann ich nicht kommen weil ich arbeite.'
const correction='Leider kann ich nicht kommen, weil ich arbeite.'
const original=first+' '+last

test('a follow-up in any chat can revise one sentence or the complete message',()=>{
  for(const scope of ['chat','git','yaml','sql','radio','dialog'] as const){
    assert.equal(noteOriginal(original,correction,scope),last)
    assert.equal(noteOriginal(original,'Das Treffen findet morgen statt.',scope),first)
    assert.equal(noteOriginal(original,first+' '+correction,scope),original)
    assert.equal(noteOriginal(last,correction,scope),last)
  }
})

test('preserves short ambiguous answers and the exact spelling of the submitted text',()=>{
  assert.equal(noteOriginal('Ja. Vielleicht.','Das wäre denkbar.','chat'),'Ja. Vielleicht.')
  assert.equal(noteOriginal('Ich morgen. Du heute.','Ich komme morgen und du heute.','chat'),'Ich morgen. Du heute.')
  const typed='Mo\u0308rgen u\u0308be ich fu\u0308r die Pru\u0308fung!'
  assert.equal(noteOriginal(first+' '+typed,'Morgen übe ich für die Prüfung.','chat'),typed)
  assert.equal(noteOriginal('Ich teste hier. Ich teste dort.','Ich teste heute.','chat'),'Ich teste dort.')
  assert.equal(noteOriginal('Ich bin in Berlin. Ich bin im Berlin.','Ich bin in Berlin.','chat'),'Ich bin im Berlin.')
  assert.equal(noteOriginal('','Ich komme.','chat'),'')
})

test('Git uses the edited team message, without the trailing tutoring instruction',()=>{
  for(const task of gitTasks){
    const text=gitPrompt(task,'Ein alter Text.').replace('Ein alter Text.',original)
    assert.equal(noteOriginal(text,correction,'git'),last)
    assert.equal(noteOriginal(text,first+' '+correction,'git'),original)
    assert.equal(noteOriginal(gitPrompt(task,''),correction,'git'),'')
  }
})

test('radio saves only the submitted opinion, never a similar line from the broadcast',()=>{
  for(const b of broadcasts){
    const text=radioPrompt(b,original)
    assert.equal(noteOriginal(text,correction,'radio'),last)
    assert.equal(noteOriginal(text,b.turns[1],'radio'),original)
    assert.equal(noteOriginal(radioPrompt(b,''),b.turns[1],'radio'),'')
  }
})

test('dialogue corrections can target different attempts without retaining role prompts',()=>{
  const d=dialogs[0]
  const second='Das wäre mich lieber.'
  const third='Dann bis Montag!'
  prepareDialog(d,0,[original,second,third].map((text,i)=>({text,index:i*2,confident:false})))
  const sent=takeDialog(d.lesson)
  assert.equal(noteOriginal(sent,correction,'dialog'),last)
  assert.equal(noteOriginal(sent,'Das wäre mir lieber.','dialog'),second)
  assert.equal(noteOriginal(sent,third,'dialog'),third)
  assert.equal(noteOriginal(sent,'Wir sehen uns nächste Woche.','dialog'),third)
  prepareDialog(d,1,[])
  assert.equal(noteOriginal(takeDialog(d.lesson),correction,'dialog'),'')
})

test('YAML and SQL template setup and code are never correction originals',()=>{
  const yaml='Ich übe Azure Pipelines auf Deutsch. Stelle mir zuerst eine Rückfrage zur Konfiguration.\n\n'+first+'\n\njobs:\n- job: Test\n  steps:\n  - script: echo intern'
  assert.equal(noteOriginal(yaml+'\n\nMein Kommentar: '+original,correction,'yaml'),last)
  assert.equal(noteOriginal(yaml+'\n\nMein Kommentar: '+original,first+' '+correction,'yaml'),original)
  assert.equal(noteOriginal(yaml,first,'yaml'),'')
  const sql='Ich übe SQL auf Deutsch. Stelle mir zuerst eine Rückfrage zu meiner Abfrage.\n\n'+first+'\n\nCREATE TABLE t (name TEXT);\n\nSELECT name FROM t;'
  assert.equal(noteOriginal(sql,first,'sql'),'')
  assert.equal(noteOriginal('SELECT name FROM t;',correction,'sql'),'')
  assert.equal(noteOriginal('trigger:\n  branches:\n    - main',correction,'yaml'),'')
})

test('do not mistake fenced code, ordinary Git commands or code examples for prose',()=>{
  const code='~~~sql\nSELECT name FROM t;\n~~~'
  assert.equal(noteOriginal(last+'\n\n'+code,correction,'chat'),last)
  assert.equal(noteOriginal(code+'\n\n'+last,correction,'sql'),last)
  assert.equal(noteOriginal(last+'\nSELECT name\nFROM t;',correction,'sql'),last)
  assert.equal(noteOriginal('Hier ist es.\n\n'+code+'\n\n'+last,'Völlig anders formuliert.','chat'),last)
  assert.equal(noteOriginal('git switch -c intern',correction,'git'),'')
  assert.equal(noteOriginal('Git ist mich neu.','Git ist mir neu.','git'),'Git ist mich neu.')
})

test('a full multi-paragraph rewrite retains the submitted paragraphs exactly',()=>{
  const text='Guten Morgen!\n\n'+original+'\n\nBis bald!'
  const revised=text.replace(last,correction)
  assert.equal(noteOriginal(text,revised,'chat'),text)
  assert.equal(noteOriginal(gitPrompt(gitTasks[0],text),revised,'git'),text)
  assert.equal(noteOriginal(gitPrompt(gitTasks[0],text),correction,'git'),last)
})
