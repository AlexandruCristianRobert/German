import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { lessons, findLesson, steps } from '../src/content'
import { checkItems, results } from '../src/check'
import { initial, decode } from '../src/learning'
import { grammarIndex } from '../src/grammarIndex'
import { dialogs } from '../src/content/dialogs'
import { articles } from '../src/content/reader'
import { courses } from '../src/courseLogic'
import { talkIds } from '../src/talkLog'
import { talkClip } from '../src/talkPractice'
import { incidentIds } from '../src/incidentTypes'
import { radioIds, radioFile } from '../src/radioTypes'
import { articleClip } from '../src/readerTypes'
import { fileName } from '../src/dialogLogic'

test('all recordings are present and have a nontrivial MPEG audio payload',()=>{
  const names = lessons.flatMap(l=>['listening','speaking','reading','shadow-0','shadow-1','shadow-2',...l.words.map((_,i)=>'word-'+i)].map(part=>l.id+'-'+part+'.mp3'))
  for(const d of dialogs)names.push(...d.lines.map((_,i)=>fileName(d.lesson,i)))
  for(const g of grammarIndex)names.push('form-'+g.id+'-fix.mp3','form-'+g.id+'-new.mp3')
  names.push(...incidentIds.map(id=>'einsatz-'+id+'.mp3'))
  names.push(...radioIds.map(radioFile))
  names.push(...courses.mix.map(c=>'kurs-'+c.id+'.mp3'))
  for(const id of talkIds){
    names.push(talkClip(id,'model')+'.mp3')
    for(const i of [0,1])names.push(talkClip(id,'ask',i)+'.mp3',talkClip(id,'reply',i)+'.mp3')
  }
  for(const a of articles)names.push(...a.paragraphs.map((_,i)=>articleClip(a.id,i)))
  assert.deepEqual(readdirSync('public/audio').filter(n=>n.endsWith('.mp3')).sort(),names.sort())
  for(const name of names){
    const file=readFileSync('public/audio/'+name)
    assert.ok(file.length>1000,name)
    assert.ok(file.subarray(0,3).toString()==='ID3'||file[0]===255,name)
  }
})

test('the B2 warm-up recommends a real task in the weakest area and preserves results',()=>{
  const correct=checkItems.map(q=>q.answer)
  assert.equal(results(correct).score,checkItems.length)
  for(const [i,item] of checkItems.entries()){
    if(item.audio)assert.ok(findLesson(item.audio))
    const [l,k]=item.target
    assert.ok(steps(findLesson(l)!).includes(k))
    assert.ok(item.options[item.answer])
    const wrong=[...correct]
    wrong[i]=(wrong[i]+1)%item.options.length
    const saved=decode(JSON.stringify({...initial(),check:{answers:wrong,day:'2026-03-10'}}))
    const result=results(saved.check!.answers)
    assert.equal(result.areas[0].area,item.area)
    assert.deepEqual(result.mistakes,[item])
  }
})
