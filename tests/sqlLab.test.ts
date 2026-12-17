import assert from 'node:assert/strict'
import {test} from 'node:test'
import initSqlJs from 'sql.js'
import {sqlExercises} from '../src/content/sql'
import {findLesson} from '../src/content'
import {sqlLessons,relatedSql} from '../src/sqlLinks'
import {evaluateSql,maxQueryLength} from '../src/sqlEngine'
import {creditSql,decode,initial,localDay,offset,saveQuery,sqlLimit} from '../src/learning'

test('all SQL lessons run in the actual WebAssembly engine, including a nonobvious counterexample',async()=>{
  const SQL=await initSqlJs()
  assert.equal(sqlLimit,maxQueryLength)
  assert.deepEqual(Object.keys(sqlLessons).sort(),sqlExercises.map(x=>x.id).sort())
  for(const item of sqlExercises){
    assert.ok(findLesson(item.lesson))
    const draft=saveQuery(initial(),item.id,item.solution)
    assert.deepEqual(decode(JSON.stringify(draft)),draft)
    assert.equal(relatedSql(item.lesson),item.id)
    assert.equal(item.german.sentence.split('___').length,2)
    assert.ok(item.german.answers.every(a=>a.trim()===a&&a))
    const result=evaluateSql(SQL,item,item.starter)
    assert.equal(result.cases[0].ok,true,item.id)
    assert.ok(result.cases.some(c=>!c.ok),item.id)
    assert.ok(result.tables.length>0&&result.cases.length>1)
    assert.ok(evaluateSql(SQL,item,item.solution+';').cases.every(c=>c.ok),item.id)
  }
})

test('incidental row order, quoted text and inner ordering are insufficient',async()=>{
  const SQL=await initSqlJs()
  const item=sqlExercises.find(x=>x.id==='versand-preis')!
  const unsorted=item.solution.split('ORDER BY')[0]
  for(const query of [unsorted,unsorted+' -- ORDER BY id','SELECT * FROM ('+item.solution+')'])
    assert.throws(()=>evaluateSql(SQL,item,query),/ORDER BY/)
})

test('SQL backups validate exercise keys and queries, repeated or stale work cannot grant extra credit',()=>{
  const {id,solution}=sqlExercises[0]
  const draft=saveQuery(initial(),id,solution)
  const day=new Date(2026,1,1,12)
  const next=offset(day,1)
  assert.equal(creditSql(draft,id,'stale',day),draft)
  const solved=creditSql(draft,id,solution,day)
  assert.equal(solved.days[localDay(day)],1)
  assert.equal(creditSql(solved,id,solution,day),solved)
  const edited=saveQuery(solved,id,'SELECT 42')
  assert.equal(creditSql(edited,id,'SELECT 42',day),edited)
  const again=creditSql(solved,id,solution,next)
  assert.equal(again.days[localDay(next)],1)
  assert.deepEqual(decode(JSON.stringify(again)),again)
  for(const sql of [{other:{query:''}},{[id]:{query:3}},{[id]:{query:'',day:'broken'}},{[id]:{query:'a'.repeat(4001)}}])
    assert.throws(()=>decode(JSON.stringify({...initial(),sql})))
})
