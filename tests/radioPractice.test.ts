import test from 'node:test'
import assert from 'node:assert/strict'
import { broadcasts } from '../src/content/radio'
import { decode, initial, localDay, toggleTask, type State } from '../src/learning'
import {
  clockLabel, completeChoices, currentTurn, radioEntry, radioPrompt, radioWords, scoreRadio,
  updateRadio, type RadioAction,
} from '../src/radioPractice'
import { noteLimit, replyLimit, type Broadcast } from '../src/radioTypes'

const [episode,other]=broadcasts
const night=new Date(2028,1,29,23,59)
const morning=new Date(2028,2,1,0,1)
const today=localDay(night)
const tomorrow=localDay(morning)
const load=(value:unknown)=>decode(JSON.stringify(value))
const read=(s:State,b=episode)=>radioEntry(s,b.id)
const act=(s:State,action:RadioAction,b=episode,date=night)=>updateRadio(s,b,read(s,b),action,date)

function choose(s:State,points:number,b:Broadcast=episode){
  return b.questions.reduce((state,q,question)=>act(state,{
    type:'choose',question,choice:question<points?q.correct:(q.correct+1)%3,
  },b),s)
}

test('older backups start empty and partially answered broadcasts resume with their notes and transcript status',()=>{
  const old=load(initial())
  assert.equal(old.radio,undefined)
  const empty=read(old)
  assert.deepEqual(empty,{choices:[-1,-1,-1],notes:'',reply:'',withText:false,checked:false})
  const pinned=toggleTask(old,'radio:'+episode.id)
  const notes='Grüße aus Köln 🎧\nWelche Änderung gilt ab März?'
  const first=act(pinned,{type:'notes',text:notes})
  const partial=act(first,{type:'choose',question:2,choice:1})
  const shown=act(partial,{type:'text'})
  const restored=load(shown)
  assert.deepEqual(restored,shown)
  assert.deepEqual(restored.pinnedTasks,['radio:'+episode.id])
  assert.deepEqual(read(restored),{...empty,notes,choices:[-1,-1,1],withText:true})
  assert.deepEqual(read(restored,other),empty)
  assert.deepEqual(read(first).choices,[-1,-1,-1])
  assert.equal(act(restored,{type:'text'}),restored)
  assert.equal(act(restored,{type:'check'}),restored)
  assert.equal(act(restored,{type:'retry'}),restored)
  const changed=act(restored,{type:'choose',question:2,choice:0})
  assert.deepEqual(read(changed).choices,[-1,-1,0])
  assert.deepEqual(changed.days,{})
})

test('invalid answers and stale events cannot change newer drafts or grade an outdated attempt',()=>{
  const ready=choose(initial(),3)
  for(const n of [-1,3,0.5,NaN,Infinity]){
    assert.equal(act(ready,{type:'choose',question:n,choice:0}),ready)
    assert.equal(act(ready,{type:'choose',question:0,choice:n}),ready)
  }
  const current=act(ready,{type:'notes',text:'Neuer Entwurf'})
  const actions:RadioAction[]=[
    {type:'choose',question:1,choice:2},{type:'notes',text:'alt'},{type:'reply',text:'alt'},
    {type:'text'},{type:'check'},{type:'retry'},
  ]
  for(const action of actions)assert.equal(updateRadio(current,episode,read(ready),action,night),current)
  const restored=load(current)
  assert.equal(updateRadio(restored,episode,read(current),{type:'check'},night),restored)
  const checked=act(restored,{type:'check'})
  assert.equal(act(checked,{type:'choose',question:0,choice:0}),checked)
  assert.equal(act(checked,{type:'text'}),checked)
  assert.equal(act(checked,{type:'check'},episode,morning),checked)
  const retry=act(checked,{type:'retry'})
  assert.equal(updateRadio(retry,episode,read(checked),{type:'retry'},night),retry)
})

test('each answer key scores all four outcomes and only three in-range choices can be checked',()=>{
  for(const invalid of [[],[0],[1,2],[0,1,2,0],[1,-1,2],[0,1,3],[0,0.5,2],[NaN,0,0]]){
    assert.equal(completeChoices(invalid),false)
  }
  for(const b of broadcasts){
    assert.equal(scoreRadio(b,read(initial(),b)),0)
    for(let points=0;points<=3;points++){
      const state=choose(initial(),points,b)
      const attempt=read(state,b)
      assert.equal(completeChoices(attempt.choices),true)
      assert.equal(scoreRadio(b,attempt),points,b.id)
      assert.deepEqual(state.days,{})
      const graded=act(load(state),{type:'check'},b)
      assert.deepEqual(read(graded,b),{...attempt,checked:true,day:today,best:points,unaided:points})
      assert.deepEqual(load(graded),graded)
    }
  }
})

test('retry preserves writing and records separate all-time and unaided scores with one credit per episode and local day',()=>{
  const shown=act(choose(initial(),3),{type:'text'})
  const assisted=load(act(shown,{type:'check'}))
  assert.equal(read(assisted).best,3)
  assert.equal(read(assisted).unaided,undefined)
  const notes='Erst zuhören, dann vergleichen.'
  const reply='Ich würde noch einen zweiten Versuch machen.'
  const written=act(act(assisted,{type:'notes',text:notes}),{type:'reply',text:reply})
  const retry=load(act(written,{type:'retry'}))
  assert.deepEqual(read(retry),{choices:[-1,-1,-1],notes,reply,withText:false,checked:false,day:today,best:3})
  const independent=act(choose(retry,2),{type:'check'})
  assert.equal(read(independent).unaided,2)
  assert.equal(read(independent).best,3)
  const lower=act(choose(act(independent,{type:'retry'}),1),{type:'check'})
  assert.equal(read(lower).unaided,2)
  assert.deepEqual(lower.days,{[today]:1})
  const second=act(choose(lower,3,other),{type:'check'},other)
  assert.deepEqual(second.days,{[today]:2})
  const beforeMidnight=load(choose(act(second,{type:'retry'}),3))
  const done=act(beforeMidnight,{type:'check'},episode,morning)
  assert.deepEqual(done.days,{[today]:2,[tomorrow]:1})
  assert.equal(read(done).day,tomorrow)
  assert.equal(read(done).unaided,3)
  assert.equal(read(done).reply,reply)
  assert.equal(read(done,other).day,today)
  assert.deepEqual(load(done),done)
})

test('the transcript can improve the overall record without changing a previous unaided score of zero',()=>{
  const heard=act(choose(initial(),0),{type:'check'})
  const repeat=act(act(heard,{type:'retry'}),{type:'text'})
  const improved=load(act(choose(repeat,3),{type:'check'}))
  assert.equal(read(improved).best,3)
  assert.equal(read(improved).unaided,0)
  assert.deepEqual(improved.days,{[today]:1})
})

test('both Unicode text fields enforce the same inclusive limits during edits and imports',()=>{
  for(const [type,limit] of [['notes',noteLimit],['reply',replyLimit]] as const){
    const text='ä'.repeat(limit-2)+'🎧'
    const full=act(initial(),{type,text})
    assert.equal(read(load(full))[type],text)
    assert.equal(act(full,{type,text:text+'!'}),full)
    assert.throws(()=>load({...full,radio:{[episode.id]:{...read(full),[type]:text+'!'}}}))
  }
})

test('restore rejects unknown episodes, extra fields, malformed attempts and inconsistent score histories',()=>{
  const draft=read(initial())
  const checked=read(act(choose(initial(),2),{type:'check'}))
  for(const radio of [null,[],true,{unknown:draft},{constructor:draft},{[episode.id]:null}]){
    assert.throws(()=>load({...initial(),radio}))
  }
  const invalid=[
    {notes:1},{reply:null},{checked:0},{withText:'yes'},{extra:'ignored'},
    {choices:null},{choices:[0,1]},{choices:[0,1,2,1]},{choices:[0,1,-2]},
    {choices:[0,1,3]},{choices:[0,1,1.2]},{choices:[0,1,'2']},
    {best:0},{unaided:0},{day:today},{checked:true,choices:[1,1,1],withText:true},
    {...checked,choices:[0,-1,2]},{...checked,unaided:undefined},{...checked,day:'2027-02-29'},
    {...checked,best:undefined},{...checked,best:4},{...checked,best:2.5},{...checked,best:'3'},
    {...checked,unaided:3},{...checked,unaided:-1},{...checked,unaided:1.5},
  ]
  for(const patch of invalid){
    assert.throws(()=>load({...initial(),radio:{[episode.id]:{...draft,...patch}}}),JSON.stringify(patch))
  }
})

test('time labels and evidence replay use the correct turn at exact boundaries and after the final word',()=>{
  assert.equal(clockLabel(0),'0:00')
  assert.equal(clockLabel(59.99),'0:59')
  assert.equal(clockLabel(65.9),'1:05')
  for(const t of [-1,NaN,Infinity])assert.equal(clockLabel(t),'0:00')
  const points=[0,5.25,12.7,18,26.8,31,43]
  assert.equal(currentTurn(points,-1),0)
  assert.equal(currentTurn(points,43),5)
  assert.equal(currentTurn(points,99),5)
  for(let i=0;i<6;i++){
    assert.equal(currentTurn(points,points[i]),i)
    assert.equal(currentTurn(points,points[i+1]-0.001),i)
  }
  for(const b of broadcasts)for(const q of b.questions){
    const active=currentTurn(points,points[q.turn])
    assert.equal(b.turns[active],b.turns[q.turn])
    assert.equal(b.speakers[active%2],b.speakers[q.turn%2])
  }
})

test('word counting keeps compounds and apostrophes together and the tutor accepts even the longest draft',()=>{
  assert.equal(radioWords('… 123 % 🎧'),0)
  assert.equal(radioWords('Grüße aus Köln! Wie geht’s im Online-Shop?'.normalize('NFD')),7)
  const reply='ü'.repeat(replyLimit)
  for(const b of broadcasts){
    const base=radioPrompt(b,'  \n')
    assert.ok(base.includes(b.title)&&base.includes(b.intro)&&base.includes(b.task))
    assert.ok(!base.includes('Meine Meinung'))
    const full=radioPrompt(b,' \n'+reply+' ')
    assert.ok(full.endsWith('Meine Meinung\n'+reply))
    assert.ok(full.length<=8000,b.id)
  }
})
