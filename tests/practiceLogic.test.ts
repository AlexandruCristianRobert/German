import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, initial, toggleTask } from '../src/learning'
import { practiceIndex } from '../src/practiceIndex'
import { clearFilters, kinds, practiceStatus, searchPractice } from '../src/practiceLogic'

const matching=(query:string)=>searchPractice({...clearFilters,query}).map(item=>item.id)

test('search offers different formats first and finds each exercise by its own name',()=>{
  const results=searchPractice(clearFilters)
  assert.equal(results.length,practiceIndex.length)
  assert.deepEqual(new Set(results.slice(0,kinds.length).map(item=>item.kind)),new Set(kinds))
  assert.equal(new Set(results.slice(0,3).map(item=>item.track)).size,3)
  for(const item of practiceIndex){
    assert.ok(matching(item.title).includes(item.id),item.title)
  }
})

test('filters support German, keyboards without umlauts, technical punctuation and multiple terms',()=>{
  for(const term of ['Höfliche Bitte','  bitte    höfliche  ','HOEFLICHE BITTE','hofliche bitte','Höfliche Bitte'.normalize('NFD')]){
    assert.equal(matching(term)[0],'syntax:alltag-02')
  }
  assert.ok(matching('C# LINQ').includes('workshop:code-08'))
  assert.ok(matching('ci/cd').includes('yaml:branch-filter'))
  assert.ok(matching('Python').includes('workshop:code-07'))
  assert.ok(matching('Konjunktiv I').includes('syntax:alltag-08'))
  assert.ok(!matching('Konjunktiv I').includes('syntax:alltag-04'))
  assert.ok(matching('Konjunktiv II').includes('syntax:alltag-04'))
  assert.ok(matching('Konjunktiv').every(k=>k.startsWith('syntax:')||k.startsWith('grammatik:')))
  assert.equal(matching('Fehlersuche Konjunktiv II').length,6)
  assert.deepEqual(matching('AZ-400'),matching('az400'))
  assert.deepEqual(matching('AZ 400'),matching('az400'))
  assert.deepEqual(matching('Konjunktiv 2'),matching('Konjunktiv II'))
  assert.deepEqual(matching('Konjunktiv 1'),matching('Konjunktiv I'))
  assert.ok(!matching('git').includes('yaml:path-filter'))
  assert.ok(matching('JavaScript Porto').includes('js:porto'))
  assert.ok(matching('Git Cherry-Pick').includes('git:hotfix'))
  assert.ok(!matching('.NET').some(id=>id.startsWith('dialog:alltag')))
  assert.ok(matching('.NET').includes('workshop:code-08'))
  assert.deepEqual(matching('CI/CD'),matching('CICD'))
  assert.deepEqual(matching('zzzz-kein-treffer'),[])
  assert.deepEqual(searchPractice({...clearFilters,track:'code',kind:'yaml'}),[])
  const sql=searchPractice({...clearFilters,track:'azure',kind:'sql'})
  assert.equal(sql.length,3)
  assert.ok(sql.every(item=>item.kind==='sql'&&item.track==='azure'))
})

test('backup allows every exercise individually, deduplicates toggles and rejects unknown shortcuts',()=>{
  const s=initial()
  const pins=practiceIndex.map(i=>i.id)
  const all=pins.reduce(toggleTask,s)
  assert.deepEqual(decode(JSON.stringify(all)).pinnedTasks,[...pins].reverse())
  assert.deepEqual(all.days,{})
  assert.equal(s.pinnedTasks,undefined)
  const removed=toggleTask(all,pins[0])
  assert.equal(removed.pinnedTasks!.length,pins.length-1)
  assert.ok(!removed.pinnedTasks!.includes(pins[0]))
  assert.equal(toggleTask(s,'dialog:missing'),s)
  for(const malformed of [['bad'],[pins[0],pins[0]],['dialog:alltag-01'],[{}],null,{foo:true},[false],['__proto__']]){
    assert.throws(()=>decode(JSON.stringify({...s,pinnedTasks:malformed})))
  }
})

test('pinned-only results keep newest first and respect all filters',()=>{
  const pins=['shadow:code-02','dialog:azure-01','shadow:code-01','lesen:hof']
  const all={...clearFilters,pinnedOnly:true}
  assert.deepEqual(searchPractice(all,pins).map(i=>i.id),pins)
  assert.deepEqual(searchPractice({...all,kind:'shadow',query:'Python'},pins).map(i=>i.id),[pins[0]])
  assert.equal(searchPractice(all).length,0)
})

test('search badges treat each exercise separately and due dates are inclusive',()=>{
  const s=initial()
  const status=(id:string)=>practiceStatus(s,practiceIndex.find(i=>i.id===id)!,100)
  assert.equal(status('syntax:code-01'),'')
  s.shadow={'code-01':{due:100,level:0,day:'2026-01-01'}}
  s.syntax={'code-01':{due:101,level:1,day:'2026-01-01'}}
  s.drafts['code-01']='Mein Entwurf'
  assert.equal(status('shadow:code-01'),'Fällig')
  assert.equal(status('syntax:code-01'),'Geübt')
  assert.equal(status('writing:code-01'),'Entwurf')
  assert.equal(status('writing:code-02'),'')
})
