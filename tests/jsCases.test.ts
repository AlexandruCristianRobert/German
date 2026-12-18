import test from 'node:test'
import assert from 'node:assert/strict'
import { parseTrial, passedCases, difference, diagnostic } from '../src/jsCases'
import { initial, decode } from '../src/learning'
import { jsLimits } from '../src/jsTypes'
import { indent } from '../src/codeTools'

test('prediction is optional, canonical JSON and distinct from authored test results',()=>{
  assert.deepEqual(parseTrial(' { "x": null } ',' '),{input:{x:null}})
  assert.deepEqual(parseTrial('null',' [ "Hallo", true, null, 2 ] '),{input:null,prediction:'["Hallo",true,null,2]'})
  assert.deepEqual(parseTrial('0','false'),{input:0,prediction:'false'})
  assert.deepEqual(parseTrial('"ß"','null'),{input:'ß',prediction:'null'})
  const expanded='['+Array(50).fill('1e20').join(',')+']'
  for(const [input,value] of [
    [expanded,'0'],['0',expanded],['', ''],['undefined','0'],['1e9999','0'],['123','{"a":1}'],['0','[[1]]'],['0','truee'],
    ['['.repeat(15)+'1'+']'.repeat(15),''],['0'.padEnd(jsLimits.input+1),''],['1','1'.padEnd(jsLimits.output+1)],
  ])assert.equal(typeof parseTrial(input,value),'string')
})

test('only a complete set of correct cases can unlock the explanation',()=>{
  const items=[{input:1,label:'Bei eins',expected:0}]
  const run={output:'0',logs:[]}
  assert.equal(passedCases(items,[run]),true)
  assert.equal(passedCases(items,[]),false)
  assert.equal(passedCases([],[]),false)
  assert.equal(passedCases(items,[run,run]),false)
  assert.equal(passedCases(items,[{...run,output:'"0"'}]),false)
  assert.equal(passedCases(items,[{...run,error:'Abbruch'}]),false)
  assert.match(difference(run,'0'),/Datentyp/)
  assert.match(difference({...run,output:'[1,2]'},[1,3]),/Position 2/)
  assert.match(difference({...run,output:'[]'},[1,3]),/Anzahl/)
  assert.match(difference({...run,output:'null'},0),/null/)
  assert.equal(diagnostic([{logs:[],error:'Zeile 2'}],'a\nb')?.line,2)
  assert.equal(diagnostic([{logs:[],error:'Zeile 9'}],'a\nb')?.line,undefined)
  assert.equal(indent('x'.repeat(2999),3,3,false,jsLimits.source),undefined)
})

test('backups contain draft text only and do not accept executable result state or unknown IDs',()=>{
  const restore=(javascript:unknown)=>decode(JSON.stringify({...initial(),javascript}))
  const draft={source:'function porto(x) {\r\n  return x\r\n}',gap:'deren',note:'Entwurf',day:'2028-04-04'}
  assert.equal(restore({porto:draft}).javascript?.porto?.source,'function porto(x) {\n  return x\n}')
  assert.equal(restore(undefined).javascript,undefined)
  for(const value of [
    {unknown:draft},{constructor:draft},[],null,{porto:null},
    ...[{source:null},{note:[]},{gap:{}},{day:'2028-02-31'},{passed:true},{source:'x'.repeat(jsLimits.source+1)},
      {note:'x'.repeat(jsLimits.note+1)},{gap:'x'.repeat(jsLimits.gap+1)}].map(p=>({porto:{...draft,...p}})),
  ])assert.throws(()=>restore(value))
})
