import test from 'node:test'
import assert from 'node:assert/strict'
import variant from '@jitl/quickjs-wasmfile-release-sync'
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core'
import { findLesson } from '../src/content'
import { jsTasks } from '../src/content/javascript'
import { runJs } from '../src/jsEngine'
import { wordCount } from '../src/jsPractice'
import { jsIds, jsLessons, jsLimits, relatedJs } from '../src/jsTypes'

test('JavaScript challenges cover the eight lesson links and fit the editor limits',()=>{
  assert.equal(jsTasks.length,8)
  assert.deepEqual(jsTasks.map(t=>t.id),jsIds)
  assert.equal(new Set(jsTasks.map(t=>t.title)).size,jsTasks.length)
  for(const task of jsTasks){
    const lesson=jsLessons[task.id]
    assert.ok(findLesson(lesson),lesson)
    assert.equal(relatedJs(lesson),task.id)
    assert.notEqual(task.starter,task.solution)
    for(const text of [task.title,task.skill,task.mission,task.hint,task.why])assert.ok(text.trim(),task.id)
    for(const source of [task.starter,task.solution]){
      assert.ok(source.length<=jsLimits.source,task.id)
      assert.match(source,new RegExp('^function '+task.entry+'\\([a-zA-Z]+\\) \\{[\\s\\S]+\\}$'),task.id)
    }
    assert.ok(task.cases.length>=5&&task.cases.length<=8,task.id)
    assert.equal(new Set(task.cases.map(item=>item.label)).size,task.cases.length,task.id)
    assert.equal(new Set(task.cases.map(item=>JSON.stringify(item.input))).size,task.cases.length,task.id)
    for(const item of task.cases){
      assert.ok(item.label.trim(),task.id)
      assert.ok(JSON.stringify(item.input).length<=jsLimits.input,item.label)
      assert.ok(JSON.stringify(item.expected).length<=jsLimits.output,item.label)
    }
  }
})

test('each transfer has one gap, usable sentence starters, and two distinct review points',()=>{
  assert.equal(new Set(jsTasks.map(t=>t.language.task)).size,jsTasks.length)
  for(const {id,language:l} of jsTasks){
    assert.equal(l.sentence.split('___').length,2,id)
    assert.ok(l.answers.length>0,id)
    for(const answer of l.answers){
      assert.ok(answer.trim()&&answer.trim()===answer&&answer.length<=jsLimits.gap,id)
      assert.ok(!answer.includes('___'),id)
    }
    for(const text of [l.cue,l.why,l.task,l.starter,...l.checklist])assert.ok(text.trim(),id)
    assert.equal(l.checklist.length,2,id)
    assert.notEqual(l.checklist[0],l.checklist[1],id)
    assert.ok(l.model.startsWith(l.starter+' '),id)
    assert.ok(wordCount(l.starter)<12,id)
    assert.ok(wordCount(l.model)>=12&&l.model.length<=jsLimits.note,id)
  }
})

test('in QuickJS every starter has both green and red cases, and every repair passes',async t=>{
  const engine=await newQuickJSWASMModuleFromVariant(variant)
  for(const task of jsTasks){
    await t.test(task.id,()=>{
      const inputs=task.cases.map(item=>item.input)
      const exercise=(source:string)=>{
        const results=runJs(engine,{source,entry:task.entry,inputs})
        assert.equal(results.length,task.cases.length)
        return results.map((result,i)=>{
          assert.equal(result.error,undefined,task.cases[i].label+' · '+result.error)
          assert.ok(result.output,task.cases[i].label)
          return result.output
        })
      }
      const before=exercise(task.starter)
      const after=exercise(task.solution)
      let failed=0
      for(const [index,item] of task.cases.entries()){
        const expected=JSON.stringify(item.expected)
        if(before[index]!==expected)failed++
        assert.equal(after[index],expected,item.label)
      }
      assert.ok(failed>0&&failed<task.cases.length)
    })
  }
})
