import assert from 'node:assert/strict'
import test from 'node:test'
import {conversation,isConversation,isDebrief,readConversation,type Turn} from '../src/conversation'
import {findMission,missions} from '../src/missions'
import type {Debrief} from '../src/missionTypes'

const report:Debrief={
  rounds:1,
  goals:[{status:'met',quote:'Zu schwer',tip:'Begründet.'},{status:'partial',quote:'schwer',tip:'Ergänze das Gewicht.'},{status:'open',quote:'',tip:'Nenne einen Preis.'}],
  strength:'Dein Einwand war verständlich.',language:'Du könntest höflicher fragen.',challenge:'Schlage eine Alternative vor.',
}
const pair:Turn[]=[{role:'user',text:'Zu schwer!'},{role:'assistant',text:'Was meinst du?',correction:'Er ist zu schwer.',explanation:'Ergänze das Verb.',report}]
const next:Turn={role:'user',text:'Der Bildband.'}

test('Each learning path has four distinct situations in two registers',()=>{
  assert.equal(missions.length,12)
  for(const key of ['id','title','opening','turn'] as const)assert.equal(new Set(missions.map(m=>m[key])).size,12)
  for(const track of ['alltag','code','azure'])for(const address of ['du','Sie']){
    assert.equal(missions.filter(m=>m.track===track&&m.address===address).length,2)
  }
  for(const m of missions){
    assert.equal(findMission(m.id),m)
    assert.match(m.id,new RegExp('^'+m.track+'-[a-z-]+$'))
    assert.equal(new Set(m.goals).size,3)
    assert.equal(new Set(m.starters).size,3)
    for(const text of [m.opening,m.turn,m.situation,...m.goals,...m.starters])assert.ok(text.trim().length>12)
  }
})

test('Only learner and partner text can enter the next request',()=>{
  const past=Array.from({length:15},(_,i)=>[{...pair[0],text:String(i)},pair[1]]).flat()
  for(const review of [true,false]){
    const result=conversation(past,review?undefined:next)
    assert.ok(isConversation(result,review))
    assert.equal(result.length,review?20:21)
    assert.equal(result[0].text,'5')
    assert.deepEqual(result[1],{role:'assistant',text:pair[1].text})
    assert.equal(result.at(-1)?.text,review?pair[1].text:next.text)
  }
  assert.equal(past[1].report,report)
})

test('Context fits the encoded body limit without cutting through a turn',()=>{
  for(const letter of ['€','ß','\u0000','"','a']){
    const history=Array.from({length:20},(_,i)=>({...pair[i%2],text:letter.repeat(7400)+i}))
    const result=conversation(history,{role:'user',text:letter.repeat(8000)})
    assert.ok(isConversation(result))
    assert.ok(Buffer.byteLength(JSON.stringify(result))<=70000)
    assert.equal(result.at(-1)!.text.length,8000)
    if(result.length>=3)assert.equal(result.at(-2)?.text,history[19].text)
  }
  const old=pair.map(t=>({...t,text:'a'.repeat(9001)}))
  assert.deepEqual(conversation([...old,...pair]),conversation(pair))
  assert.deepEqual(conversation([...pair,...old],next),[next])
})

test('Tab history restores paired conversations, strips extra fields and drops malformed assessments',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(readConversation(JSON.stringify(pair)))),pair)
  for(const bad of [{},null,[pair[0]],[pair[1],next],[next,next],new Array(31).fill(pair).flat()]){
    assert.deepEqual(readConversation(JSON.stringify(bad)),[])
  }
  assert.deepEqual(JSON.parse(JSON.stringify(readConversation(JSON.stringify([{...next,report,notes:'Private'}, {...pair[1],report:{},correction:null}])))),[next,{role:'assistant',text:pair[1].text,explanation:pair[1].explanation}])
  for(const bad of [
    {...report,rounds:0},{...report,rounds:11},{...report,goals:[]},
    {...report,goals:[{...report.goals[0],status:'open'},...report.goals.slice(1)]},
    {...report,goals:[{...report.goals[0],quote:''},...report.goals.slice(1)]},
    {...report,challenge:' '},
  ])assert.equal(isDebrief(bad),false)
})
