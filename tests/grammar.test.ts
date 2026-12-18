import test from 'node:test'
import assert from 'node:assert/strict'
import { grammar, findGrammar } from '../src/content/grammar'
import { grammarAlltag } from '../src/content/grammarAlltag'
import { grammarAzure } from '../src/content/grammarAzure'
import { grammarCode } from '../src/content/grammarCode'
import { grammarIndex, topicKeys } from '../src/grammarIndex'
import { trackKeys } from '../src/content'
import { corrected, creditGrammar, grammarList, grammarStatus, independent, matchForm, spellingTip, tutorExercise } from '../src/grammarLogic'
import { decode, initial, localDay, type State } from '../src/learning'
import { suggest } from '../src/dailyPlan'
import { practiceIndex } from '../src/practiceIndex'
import { validPlan } from '../src/planState'

const now=new Date(2027,2,17,13,30)
const time=now.getTime()
const day=localDay(now)
const id='code-praep-2'

test('each grammar pattern has two real error hunts and transfers in each of the three contexts',()=>{
  const all=[...grammarAlltag,...grammarCode,...grammarAzure]
  assert.equal(grammarIndex.length,48)
  assert.deepEqual(all.map(g=>g.id).sort(),grammarIndex.map(g=>g.id).sort())
  assert.equal(new Set(all.map(g=>g.transfer)).size,48)
  assert.equal(new Set(grammar.map(g=>corrected(g))).size,48)
  for(const key of topicKeys){
    for(const track of trackKeys){
      assert.equal(grammar.filter(g=>g.topic===key&&g.track===track).length,2)
    }
  }
  for(const g of grammar){
    assert.ok(g.parts.length>=3&&g.parts.length<=6,g.id)
    assert.ok(g.parts.every(p=>p.trim()&&p.trim()===p),g.id)
    assert.ok(Number.isInteger(g.wrong)&&g.wrong>=0&&g.wrong<g.parts.length,g.id)
    assert.doesNotMatch(g.parts[g.wrong],/^[.,?!]|[.,?!]$/u,g.id)
    assert.ok(g.fix.length&&g.answer.length&&g.cue&&g.task&&g.why.length>25,g.id)
    assert.equal(g.transfer.split('___').length,2,g.id)
    assert.equal(matchForm(g.parts[g.wrong],g.fix),undefined,g.id)
    for(const options of [g.fix,g.answer]){
      assert.ok(new Set(options).size===options.length)
      for(const form of options){
        assert.ok(form&&form.trim()===form&&form.length<=140,g.id)
        assert.doesNotMatch(form,/[.,?!]$/u,g.id)
        assert.equal(matchForm(form,options),form)
      }
    }
    assert.ok(!g.fix.some(f=>g.answer.includes(f)),g.id)
    const preview=practiceIndex.find(p=>p.id==='grammatik:'+g.id)!
    assert.equal(preview.title,g.title)
    assert.equal(preview.href,'#grammatik/'+g.id)
    assert.equal(preview.track,g.track)
    assert.ok(!preview.keywords.includes(corrected(g).toLocaleLowerCase('de')))
    const draft=tutorExercise(g)
    assert.ok(draft.includes(corrected(g))&&draft.includes(g.transfer.replace('___',g.answer[0])))
    assert.ok(!draft.includes(g.parts.join(' ')))
  }
})

test('accepts equivalent article contractions, unicode normalization and spacing but coaches capitalization',()=>{
  const options=findGrammar(id)!.fix
  assert.equal(matchForm('  von   dem. ',options),'von dem')
  assert.equal(matchForm('vom',options),'vom')
  assert.equal(matchForm('früher',['früher']),'früher')
  assert.equal(matchForm('warmes',['Warmes']),undefined)
  assert.match(spellingTip('warmes',['Warmes']),/Groß-/)
  assert.match(spellingTip('wurde',['würde']),/Umlaute/)
  assert.match(spellingTip('ab zu holen',['abzuholen']),/zusammenschreiben/)
  assert.match(spellingTip('bei',['bei der']),/ganze Wortgruppe/)
  assert.match(spellingTip('sehr gut',['gut']),/viele Wörter/)
  assert.equal(matchForm('',['Warmes']),undefined)
  assert.equal(independent(['find','find','apply']),1)
})

test('completion counts once per day, schedules difficulty at ten minutes and successful recall on due date',()=>{
  const first=creditGrammar(initial(),id,2,now)
  assert.equal(first.days[day],1)
  assert.deepEqual(first.grammatik?.[id],{day,level:0,due:time+600000,score:2})
  assert.equal(grammarStatus(first,id,time),'Geübt')
  assert.equal(grammarStatus(first,id,time+600000),'Fällig')
  const early=creditGrammar(first,id,3,new Date(time+1000))
  assert.equal(early.grammatik?.[id].level,0)
  assert.equal(early.grammatik?.[id].due,time+600000)
  const due=creditGrammar(early,id,3,new Date(time+600000))
  assert.equal(due.grammatik?.[id].level,1)
  assert.equal(due.days[day],1)
  assert.equal(creditGrammar(due,'invalid',3,now),due)
  assert.equal(creditGrammar(due,id,-1,now),due)
  assert.equal(creditGrammar(due,id,4,now),due)
})

test('overdue forms precede new work, exclude the current item and honor topic and track',()=>{
  let state=creditGrammar(initial(),id,2,new Date(time-900000))
  state=creditGrammar(state,'azure-praep-1',3,now)
  const mixed=grammarList(state,time,'mix')
  assert.equal(mixed[0].id,id)
  assert.equal(mixed.at(-1)?.id,'azure-praep-1')
  assert.equal(grammarList(state,time,'code','praep',id)[0].id,'code-praep-1')
  assert.equal(grammarList(state,time,'mix','praep',id).length,5)
  assert.equal(grammarList(state,time,'azure').length,16)
})

test('grammar review integrates with daily planning, excludes early repeats and marks corrected attempts',()=>{
  const yesterday=new Date(time-86400000)
  const before=creditGrammar(initial(),id,1,yesterday)
  const task={kind:'grammatik',id,reason:'due'} as const
  assert.deepEqual(suggest(before,now,5)[0],task)
  assert.ok(!suggest({...before,focus:'azure'},now,5).some(item=>item.kind==='grammatik'))
  assert.ok(!suggest(before,now,5,['grammatik:'+id]).some(item=>item.kind==='grammatik'))
  const active:State={...before,plan:{day,items:[task],marks:{},focus:'mix'}}
  const done=creditGrammar(active,id,1,now)
  assert.equal(done.plan!.marks['grammatik:'+id],'practice')
  assert.ok(!suggest(done,new Date(time+900000),5).some(item=>item.kind==='grammatik'))
  const solved=creditGrammar(done,id,3,new Date(time+900000))
  assert.equal(solved.plan!.marks['grammatik:'+id],'ok')
  assert.equal(solved.days[day],1)
  assert.deepEqual(decode(JSON.stringify(solved)),solved)
  assert.equal(validPlan({...active.plan,items:[{...task,id:'invalid'}]}),false)
})

test('old backups still load and malformed drill data cannot enter storage',()=>{
  const prior=initial()
  assert.deepEqual(decode(JSON.stringify(prior)),prior)
  const entry={level:1,day,score:3,due:time}
  for(const bad of [{unknown:entry},{[id]:null},{[id]:{...entry,score:0.5}},{[id]:{...entry,score:4}},
    {[id]:{...entry,due:-1}},{[id]:{...entry,level:99}},{[id]:{...entry,day:'2025-02-29'}},{[id]:{...entry,extra:true}}]){
    assert.throws(()=>decode(JSON.stringify({...prior,grammatik:bad})))
  }
})
