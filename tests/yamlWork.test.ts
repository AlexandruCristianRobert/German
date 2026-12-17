import test from 'node:test'
import assert from 'node:assert/strict'
import { yamlTasks } from '../src/content/yaml'
import { findLesson } from '../src/content'
import { yamlIds, yamlLimit, answerLimit } from '../src/yamlTypes'
import { savePipeline, saveExplanation, creditPipeline, scramble, indent, lineRange } from '../src/yamlWork'
import { initial, decode, localDay } from '../src/learning'
import { parsePipeline } from '../src/yamlParse'
import { expectations, simulate } from '../src/yamlSimulation'

test('all Azure repair exercises expose a failing behavior and a fully tested fix',()=>{
  assert.deepEqual(yamlTasks.map(t=>t.id),yamlIds)
  for(const task of yamlTasks){
    assert.ok(findLesson(task.lesson)?.lab,task.lesson)
    assert.ok(task.cases.length>=5)
    assert.equal(new URL(task.source).hostname,'learn.microsoft.com')
    const {parts}=task.german
    assert.ok(new Set(parts).size===parts.length&&parts.length>=4)
    for(const n of [0,.5,.999]){
      const tiles=scramble(parts,()=>n)
      const ordered=parts.map((_,i)=>i)
      assert.notDeepEqual(tiles,ordered)
      assert.deepEqual(tiles.toSorted(),ordered)
    }
    for(const source of [task.starter,task.solution]){
      const parsed=parsePipeline(task,source)
      assert.ok(parsed.ok,task.id)
      const evidence=simulate(task,parsed.config)
      assert.deepEqual(evidence.map(({label,expected})=>({label,expected})),expectations(task))
      assert.equal(evidence.every(e=>e.pass),source===task.solution,task.id)
      for(const row of evidence)assert.ok(row.reason.length>15)
    }
  }
})

test('old backups work and invalid YAML drafts cannot corrupt stored progress',()=>{
  const old=initial()
  assert.deepEqual(decode(JSON.stringify(old)),old)
  const task=yamlTasks[0]
  const draft=saveExplanation(savePipeline(old,task,task.solution),task,'Ich schlage vor, dass wir beide Zweige prüfen.')
  assert.deepEqual(decode(JSON.stringify(draft)),draft)
  const windows=savePipeline(old,task,task.solution.replaceAll('\n','\r\n'))
  assert.equal(decode(JSON.stringify(windows)).yaml?.[task.id].source,task.solution)
  assert.equal(savePipeline(draft,task,'-'.repeat(yamlLimit+1)),draft)
  assert.equal(saveExplanation(draft,task,'-'.repeat(answerLimit+1)),draft)
  for(const bad of [{source:12},{source:'x'.repeat(yamlLimit+1)},{source:'',day:'2026-02-31'},
      {source:'',comment:'x'.repeat(answerLimit+1)},{source:'',answers:[1]}]){
    assert.throws(()=>decode(JSON.stringify({...old,yaml:{[task.id]:bad}})))
  }
  assert.throws(()=>decode(JSON.stringify({...old,yaml:{bad:{source:''}}})))
})

test('both stages, fresh source and one daily credit are required',()=>{
  const task=yamlTasks[0],source=task.solution,order=task.german.parts.map((_,i)=>i)
  const date=new Date(2028,1,29,23,59)
  const state=savePipeline(initial(),task,source)
  for(const wrong of [[],order.slice(1),order.toReversed()])assert.equal(creditPipeline(state,task,source,wrong,date),state)
  assert.equal(creditPipeline(state,task,source+'x',order,date),state)
  const saved=creditPipeline(state,task,source,order,date)
  assert.equal(saved.days[localDay(date)],1)
  const edited=savePipeline(saveExplanation(saved,task,'Probe'),task,source+'\n')
  assert.equal(creditPipeline(edited,task,source+'\n',order,date),edited)
  const next=creditPipeline(edited,task,source+'\n',order,new Date(2028,2,1))
  assert.equal(next.days['2028-03-01'],1)
  assert.equal(next.yaml?.[task.id]?.comment,'Probe')
  assert.deepEqual(decode(JSON.stringify(next)),next)
})

test('indentation respects the selection, following lines, cursor and size limit',()=>{
  const code='a\nbb\n cc\nd'
  const result=indent(code,2,9,false)!
  assert.equal(result.source,'a\n  bb\n   cc\nd')
  assert.equal(result.source.slice(result.start,result.end),'bb\n   cc')
  assert.equal(indent(result.source,result.start,result.end,true)!.source,code)
  assert.deepEqual(indent('  main',0,0,true),{source:'main',start:0,end:0})
  assert.deepEqual(indent('  main',5,5,false),{source:'    main',start:7,end:7})
  assert.equal(indent('x'.repeat(yamlLimit),0,1,false),undefined)
  assert.deepEqual(lineRange(code,2),{start:2,end:4})
  assert.deepEqual(lineRange(code,9),{start:9,end:10})
})

test('trigger examples distinguish common overly broad and literal-only filters',()=>{
  const alternatives=[
    [0,'[main, release, release/*]'],
    [0,'[main, release/sommer, release/herbst]'],
    [1,'{branches: {exclude: [feature/*, develop]}, paths: {include: [bilder/**, katalog.json]}}'],
    [1,'{branches: {include: [main]}, paths: {include: [bilder/halle.jpg, bilder/archiv/**, katalog.json]}}'],
    [2,'{branches: {exclude: [release/archiv, feature/*]}, paths: {include: [plan/**], exclude: [plan/hilfe/**]}}'],
    [2,'{branches: {include: [main, release/*], exclude: [release/archiv]}, paths: {include: [plan/linien.csv, plan/bus/**]}}'],
  ] as const
  for(const [index,trigger] of alternatives){
    const task=yamlTasks[index]
    assert.ok(task.kind==='trigger')
    const parsed=parsePipeline(task,'trigger: '+trigger+'\nsteps:\n- script: '+task.script)
    assert.ok(parsed.ok)
    assert.ok(simulate(task,parsed.config).some(c=>!c.pass),trigger)
  }
})
