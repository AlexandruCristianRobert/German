import test from 'node:test'
import assert from 'node:assert/strict'
import { articles } from '../src/content/reader'
import { broadcasts } from '../src/content/radio'
import { lessons } from '../src/content'
import { radioLessons } from '../src/radioTypes'
import { fromPassage, nextName, searchOwn } from '../src/ownSource'
import { draftProblem, gapParts } from '../src/ownLogic'
import { blankDraft, ownLimits, type OwnDraft } from '../src/ownTypes'

test('all lesson, reading and broadcast sources fit the editor and can produce cards',()=>{
  function exercise(d:OwnDraft){
    assert.ok(d.example.length<=ownLimits.example,d.origin)
    assert.equal(draftProblem({...d,term:'Muster',meaning:'Beispiel'},[]),'',d.origin)
  }
  for(const l of lessons){
    exercise(fromPassage(l.track,'lesson/'+l.id,l.reading))
    exercise(fromPassage(l.track,'hoeren/'+l.id,l.listening))
  }
  for(const b of broadcasts){
    const l=lessons.find(x=>x.id===radioLessons[b.id])!
    for(const text of b.turns)exercise(fromPassage(l.track,'radio/'+b.id,text))
  }
  for(const a of articles){
    for(const p of a.paragraphs)exercise(fromPassage(a.track,'lesen/'+a.id,p))
    for(const w of a.words){
      const p=a.paragraphs.find(t=>t.includes(w.phrase))!
      const d=fromPassage(a.track,'lesen/'+a.id,p,w.phrase,w.meaning)
      assert.equal(draftProblem(d,[]),'',a.id+' '+w.phrase)
      assert.equal(d.gap,w.phrase)
      assert.ok(p.includes(d.example))
      assert.equal(gapParts(d).join(w.phrase),d.example)
    }
  }
})

test('card examples distinguish words from inflected forms while allowing deliberate suffix practice',()=>{
  const parts=(example:string,gap:string)=>gapParts({...blankDraft(),example,gap})
  assert.deepEqual(parts('Zwei Monate, jeden Monat, pro Monat.','Monat'),['Zwei Monate, jeden ', ', pro ', '.'])
  assert.deepEqual(parts('Freundlichkeit und Dankbarkeit','keit'),['Freundlich',' und Dankbar',''])
  assert.deepEqual(parts('Am Sonntag kommt er an.','am'),[])
  assert.deepEqual(parts('Arbeitszeit. Zeit für Zeit.','Zeit'),['Arbeitszeit. ',' für ','.'])
})

test('umlaut search, German sharp s and due times remain readable',()=>{
  assert.equal(searchOwn('   DIE   MÜHLE  AN DER STRAẞE   '),'die muehle an der strasse')
  assert.equal(searchOwn('Öl und Käse'),'oel und kaese')
  assert.equal(nextName(undefined,0),'Neu')
  assert.equal(nextName({due:0},0),'Fällig')
  assert.equal(nextName({due:61000},0),'In 2 Min.')
  assert.ok(nextName({due:86400000},0).includes(' · '))
})
