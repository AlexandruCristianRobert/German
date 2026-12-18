import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gitTasks } from '../src/content/git'
import { creditGit, draftFor, emptyGit, gitPrompt, noteReady, replayGit, updateGit, wordCount } from '../src/gitPractice'
import { gitLimits, type GitDraft } from '../src/gitTypes'
import { decode, initial, localDay, type State } from '../src/learning'

const task=gitTasks[0]
const {id,solution,language}=task
const today=new Date(2026,3,13,16)
const tomorrow=new Date(2026,3,14,9)
const full:GitDraft={commands:solution,note:language.model,gap:language.answers[0]}
const state=(patch:Partial<GitDraft>={}):State=>({...initial(),git:{[id]:{...full,...patch}}})
const read=(s:State)=>draftFor(s,id)

test('restore only replays accepted changes, and rolls the entire history back on invalid input',()=>{
  const solved=replayGit(task,solution)
  assert.ok(solved.valid&&task.check(solved.repo).every(g=>g.pass))
  for(const steps of [[...solution,'git status'],[...solution,'git add versand.ts'],['git merge main'],['git add . && git commit'],Array(17).fill('git add .')]){
    assert.deepEqual(replayGit(task,steps),{valid:false,repo:task.initial})
  }
  assert.equal(replayGit(task,[]).repo,task.initial)
})

test('prior backups and Unicode notes survive, oversized data and unrecognized fields fail validation',()=>{
  const load=(s:unknown)=>decode(JSON.stringify(s))
  assert.equal(read(load(initial())),emptyGit)
  assert.deepEqual(read(load(state())),full)
  for(const invalid of [{commands:['git status\nwhoami']},{commands:['git '+'.'.repeat(140)]},{commands:Array(17).fill('git add .')},
    {commands:[null]},{commands:'git status'},{commands:['echo']},{note:0},{note:'s'.repeat(gitLimits.note+1)},
    {gap:null},{gap:'ä'.repeat(101)},{day:'2025-02-29'},{newBranch:true}]){
    assert.throws(()=>load({...initial(),git:{[id]:{...full,...invalid}}}))
  }
  assert.throws(()=>load({...initial(),git:{unknown:full}}))
})

test('team notes require words and every B2 exercise fits the tutor with the longest allowed message',()=>{
  assert.equal(wordCount('Über die E-Mail hieß es: „Geht’s?“ 100 % 👋'),6)
  assert.equal(noteReady(task,'1 ! 2 . + 55 +- ! 2,7'),false)
  for(const t of gitTasks){
    assert.equal(noteReady(t,t.language.starter),false)
    assert.equal(noteReady(t,t.language.model),true)
    const note='ß'.repeat(gitLimits.note)
    const prompt=gitPrompt(t,note)
    assert.ok(prompt.length<=8000&&prompt.includes(t.mission)&&prompt.includes(t.language.task)&&prompt.includes(note))
    assert.ok(!gitPrompt(t,' ').includes('Meine Nachricht ans Team'))
  }
})

test('only actual outcomes, a correct German gap and an explicitly reviewed current message count',()=>{
  const ready=state()
  const changed=updateGit(ready,id,read(ready),{note:full.note+' Danke.'})
  assert.equal(updateGit(changed,id,read(ready),{commands:[]}),changed)
  assert.equal(creditGit(changed,task,read(ready),true,today),changed)
  assert.equal(creditGit(ready,task,read(ready),false,today),ready)
  for(const patch of [{commands:solution.slice(1)},{commands:[...solution,'git unknown']},{note:'kurz'},{gap:'falsch'}]){
    const s=state(patch)
    assert.equal(creditGit(s,task,read(s),true,today),s)
  }
  const done=creditGit(changed,task,read(changed),true,today)
  assert.equal(done.days[localDay(today)],1)
  assert.equal(read(done).day,localDay(today))
  const reset=updateGit(done,id,read(done),{commands:[]})
  assert.deepEqual(read(reset),{note:read(changed).note,commands:[],day:localDay(today)})
  const retry=updateGit(reset,id,read(reset),{commands:solution})
  assert.equal(creditGit(retry,task,read(retry),true,tomorrow),retry)
  const verified=updateGit(retry,id,read(retry),{gap:language.answers[0]})
  assert.equal(creditGit(verified,task,read(verified),true,today),verified)
  const next=creditGit(verified,task,read(verified),true,tomorrow)
  assert.deepEqual(next.days,{[localDay(today)]:1,[localDay(tomorrow)]:1})
})
