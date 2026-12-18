import test from 'node:test'
import assert from 'node:assert/strict'
import { talks } from '../src/content/talks'
import { initial, decode, type State, localDay } from '../src/learning'
import { currentTalk, outline, finishTalk, advice, chooseTalk, talkClip } from '../src/talkPractice'
import { talkOriginal, prepareTalk, takeTalk } from '../src/talkBridge'
import { cueLimit, talkIds, type TalkResult } from '../src/talkLog'

const attempt:Omit<TalkResult,'day'>={seconds:101,reply:23,marks:[true,false,true,false],question:1}
const today=new Date(2027,2,27,23,55)
const next=new Date(2027,2,28,0,1)
const id=talks[0].id
const backup=(s:State)=>decode(JSON.stringify(s))

test('notes remain separate by topic and outside the daily score',()=>{
  let s=initial()
  assert.equal(backup(s).talks,undefined)
  assert.deepEqual(talks.map(t=>t.id),talkIds)
  for(const [i,talk] of talks.entries()){
    s=outline(s,talk.id,i%4,talk.title)
    assert.equal(currentTalk(s,talk.id).notes[i%4],talk.title)
    assert.equal(talkClip(talk.id,'model'),'talk-'+talk.id+'-model')
  }
  assert.equal(currentTalk(s,id).notes[0],talks[0].title)
  assert.deepEqual(s.days,{})
  assert.deepEqual(backup(s),s)
  assert.equal(outline(s,id,-1,'Text'),s)
  assert.equal(outline(s,id,4,'Text'),s)
  assert.equal(outline(s,'unknown',0,'Text'),s)
  assert.equal(outline(s,id,1,'X'.repeat(cueLimit+1)),s)
  assert.equal(outline(s,id,0,'').talks?.[id],undefined)
})

test('assessment saves the latest improvement focus, with one credit per local day and topic',()=>{
  const start=outline(initial(),id,2,'Bänke im Schatten')
  const s=finishTalk(start,id,attempt,today)
  assert.match(advice(s.talks![id].last!.marks),/^Begründung/)
  const again=finishTalk(s,id,{...attempt,seconds:126,marks:[true,true,true,true]},today)
  assert.match(advice(again.talks![id].last!.marks),/anderes Publikum/)
  assert.equal(again.talks![id].notes[2],'Bänke im Schatten')
  assert.equal(again.days[localDay(today)],1)
  const tomorrow=finishTalk(again,id,attempt,next)
  assert.deepEqual(tomorrow.days,{[localDay(today)]:1,[localDay(next)]:1})
  assert.equal(tomorrow.talks![id].last?.seconds,101)
  assert.deepEqual(backup(tomorrow),tomorrow)
  for(const invalid of [{marks:[]},{marks:[true]},{seconds:181},{reply:0},{question:5}]){
    assert.equal(finishTalk(s,id,{...attempt,...invalid} as typeof attempt,next),s)
  }
  assert.equal(finishTalk(s,'constructor',attempt,next),s)
})

test('topic choice starts with new work and then returns to a weak assessment or the oldest attempt',()=>{
  let s:State={...initial(),focus:'azure'}
  const azure=talks.filter(t=>t.track==='azure')
  for(const [i,t] of azure.entries()){
    assert.equal(chooseTalk(s),t)
    const marks=new Array(4).fill(i!==2)
    s=finishTalk(s,t.id,{...attempt,marks},i===1?today:next)
  }
  assert.equal(chooseTalk(s),azure[2])
  s=finishTalk(s,azure[2].id,{...attempt,marks:new Array(4).fill(true)},next)
  assert.equal(chooseTalk(s),azure[1])
  assert.equal(chooseTalk(s,'code').track,'code')
  assert.equal(chooseTalk(s,'freigabe').id,'freigabe')
})

test('backups reject private artifacts and malformed attempts',()=>{
  const last={...attempt,day:'2028-02-29'}
  const valid={last,notes:['','','','']}
  const restore=(talks:unknown)=>decode(JSON.stringify({...initial(),talks}))
  assert.deepEqual(restore({[id]:valid}).talks?.[id],valid)
  for(const malformed of [null,[],{constructor:valid},{[id]:{...valid,transcript:'x'}},
    {[id]:{...valid,notes:['x']}},{[id]:{...valid,notes:['','','','y'.repeat(cueLimit+1)]}},
    ...[{seconds:0},{reply:46},{audio:'blob:private'},{question:'0'},{marks:[0,true,false,true]},{day:'2027-02-29'}]
      .map(p=>({[id]:{...valid,last:{...last,...p}}})),
  ])assert.throws(()=>restore(malformed))
})

test('tutor handoff is one-time, limited to selected text and the relevant question, with a matching notebook entry',()=>{
  const t=talks[0]
  const speech='Der Platz ist oft leer. Ich hätte gern eine Bank.'
  const reply='Da haben Sie recht. Wir könnten für die Lieferungen eine feste Zeit vereinbaren.'
  prepareTalk(t,1,speech,reply)
  const draft=takeTalk(t.id)
  assert.equal(takeTalk(t.id),'')
  assert.ok(draft.includes(t.questions[1])&&draft.includes(speech)&&draft.includes(reply))
  assert.ok(!draft.includes(t.questions[0])&&!draft.includes(t.model)&&!draft.includes(t.answers[1]))
  assert.equal(talkOriginal(draft,'Wir könnten für Lieferungen eine feste Zeit vereinbaren.'),'Wir könnten für die Lieferungen eine feste Zeit vereinbaren.')
  assert.equal(talkOriginal(draft,'Vortrag\n\n'+speech+'\n\nAntwort\n\n'+reply),speech+'\n\n'+reply)
  assert.equal(talkOriginal(draft,'Vortrag\n\nDer Platz ist oft leer. Ich hätte gerne eine Bank.'),speech)
  prepareTalk(t,0,'',reply)
  assert.equal(talkOriginal(takeTalk(t.id),reply),reply)
  prepareTalk(t,0,speech,'')
  assert.equal(talkOriginal(takeTalk(t.id),'Ich hätte gerne eine Bank.'),'Ich hätte gern eine Bank.')
  prepareTalk(t,0,'',reply)
  assert.equal(takeTalk(talks[1].id),'')
  assert.equal(takeTalk(t.id),'')
  prepareTalk(t,1,'','')
  assert.match(takeTalk(t.id),/Rückfrage/)
  assert.throws(()=>prepareTalk(t,0,'x'.repeat(8000),''))
  assert.equal(takeTalk(t.id),'')
})
