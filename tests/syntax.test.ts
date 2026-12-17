import test from 'node:test'
import assert from 'node:assert/strict'
import { puzzles } from '../src/content/syntax'
import { lessons } from '../src/content'
import { decode, initial, localDay } from '../src/learning'
import { makeRound, matches, orders, saveSyntax, sentence, shuffled } from '../src/syntaxLogic'

test('each lesson has a sentence, a hint and a rationale, with valid word orders',()=>{
  assert.deepEqual(puzzles.map(p=>p.id).sort(),lessons.map(l=>l.id).sort())
  for(const p of puzzles){
    assert.ok(p.parts.length>=3&&p.parts.length<=6,p.id)
    assert.equal(new Set(p.parts).size,p.parts.length,p.id)
    for(const s of [p.topic,p.en,p.start,p.hint,p.why,...p.parts])assert.ok(s&&s===s.trim(),p.id)
    for(const order of orders(p)){
      assert.deepEqual([...order].sort(),p.parts.map((_,i)=>i),p.id)
      assert.ok(matches(p,sentence(p,order).replaceAll(' ','  ').slice(0,-1)),p.id)
    }
    for(const r of [0,.5,.9999999]){
      const tiles=shuffled(p,()=>r)
      assert.deepEqual([...tiles].sort(),p.parts.map((_,i)=>i))
      assert.ok(!matches(p,sentence(p,tiles)),p.id)
    }
  }
})

test('practice spans tracks, honors explicit lessons and excludes reviews that are still early',()=>{
  const date=new Date(2026,1,1,11)
  const day=localDay(date)
  const first=makeRound(puzzles,initial(),'mix',+date)
  assert.deepEqual(first.map(p=>p.id),['alltag-01','code-01','azure-01','alltag-02','code-02'])
  const weak=saveSyntax(initial(),'code-03',false,date)
  assert.ok(!makeRound(puzzles,weak,'code',+date).find(p=>p.id==='code-03'))
  assert.equal(makeRound(puzzles,weak,'code',+date,'code-03')[0].id,'code-03')
  assert.equal(makeRound(puzzles,weak,'mix',+date+600000)[0].id,'code-03')
  assert.ok(makeRound(puzzles,weak,'azure',+date,'code-03').every(p=>p.id.startsWith('azure-')))
  const solved=saveSyntax(weak,'code-03',true,new Date(+date+600000))
  assert.equal(solved.days[day],1)
  assert.equal(solved.syntax?.['code-03'].level,1)
  const early=saveSyntax(solved,'code-03',true,new Date(+date+620000))
  assert.deepEqual(early,solved)
  const tomorrow=saveSyntax(early,'code-03',true,new Date(+date+86400000+601000))
  assert.equal(tomorrow.syntax?.['code-03'].level,2)
  assert.equal(tomorrow.days['2026-02-02'],1)
})

test('caught-up learners can cycle through the full set without stretching review intervals',()=>{
  const date=new Date(2026,1,1,11)
  const done=puzzles.reduce((s,p)=>saveSyntax(s,p.id,true,date),initial())
  const first=makeRound(puzzles,done,'code',+date)
  const second=makeRound(puzzles,done,'code',+date,undefined,first.map(p=>p.id))
  const third=makeRound(puzzles,done,'code',+date,undefined,second.map(p=>p.id))
  assert.equal(new Set([...first,...second,...third]).size,12)
})

test('old and new backups work, corrupt sentence reviews are rejected',()=>{
  const old=initial()
  assert.deepEqual(decode(JSON.stringify(old)),old)
  const updated=saveSyntax(old,'alltag-01',false,new Date())
  assert.deepEqual(decode(JSON.stringify(updated)),updated)
  for(const syntax of [null,[],{'code-50':updated.syntax?.['alltag-01']},{'azure-01':{level:0,due:123,day:'2025-02-29'}}]){
    assert.throws(()=>decode(JSON.stringify({...old,syntax})))
  }
})
