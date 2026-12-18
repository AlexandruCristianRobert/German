import test from 'node:test'
import assert from 'node:assert/strict'
import { findLesson, lessons, steps, trackKeys } from '../src/content'
import { dialogs } from '../src/content/dialogs'
import { gitTasks } from '../src/content/git'
import { grammar } from '../src/content/grammar'
import { jsTasks } from '../src/content/javascript'
import { broadcasts, radioLesson } from '../src/content/radio'
import { articles } from '../src/content/reader'
import { sqlExercises } from '../src/content/sql'
import { talks } from '../src/content/talks'
import { yamlTasks } from '../src/content/yaml'
import { activity, courses } from '../src/courseLogic'
import { gitLessons } from '../src/gitTypes'
import { jsLessons } from '../src/jsTypes'
import { normalize } from '../src/learning'
import type { Track } from '../src/types'

const chapters=trackKeys.flatMap(track=>courses[track])
const exercises=chapters.flatMap(chapter=>chapter.steps)

test('three six-chapter routes and the mixed course expose the same 72 distinct exercises',()=>{
  assert.equal(chapters.length,18)
  for(const track of trackKeys){
    assert.deepEqual(courses[track].map(c=>c.id),[1,2,3,4,5,6].map(n=>track+'-'+n))
  }
  for(const c of chapters)assert.equal(c.steps.length,4,c.id)
  assert.equal(new Set(exercises.map(s=>s.path)).size,72)
  assert.deepEqual(courses.mix.map(c=>c.id).sort(),chapters.map(c=>c.id).sort())
})

test('course milestones, transfer phrases and exercise instructions are concise and distinct',()=>{
  function check(values:string[],max:number,min=1){
    const seen=new Set<string>()
    for(const text of values){
      assert.equal(text,text.trim())
      assert.ok(text.length>=min&&text.length<=max,text+' ('+text.length+')')
      assert.doesNotMatch(text,/\n|___|undefined/u)
      assert.ok(!seen.has(normalize(text)),'Repeated course text · '+text)
      seen.add(normalize(text))
    }
  }
  check(chapters.map(c=>c.title),42)
  check(chapters.map(c=>c.goal),135)
  check(chapters.map(c=>c.phrase),120,15)
  check(exercises.map(s=>s.title),55)
  check(exercises.map(s=>s.tip),152)
  for(const c of chapters)assert.match(c.goal,/^Du /u,c.id)
})

test('each route varies the formats, includes three talks and ends every chapter with production',()=>{
  for(const track of trackKeys){
    const paths=courses[track].flatMap(c=>c.steps.map(s=>s.path))
    const formats=new Set(paths.map(activity))
    assert.ok(formats.size>=6,track)
    assert.equal(paths.filter(p=>p.startsWith('vortrag/')).length,3,track)
    for(const kind of ['radio','lesen','dialog','grammatik']){
      assert.ok(paths.some(p=>p.startsWith(kind+'/')),track+' · '+kind)
    }
    for(const c of courses[track]){
      assert.match(c.steps[3].path,/^(?:vortrag\/|dialog\/|drill\/[^/]+\/(?:writing|speaking)$)/u,c.id)
    }
  }
})

// Derive exact addresses from the exercise banks, including real lesson
// skills and both dialogue roles. The logic suite tests completion records.
const targets=new Map<string,Track>()
for(const l of lessons)for(const skill of steps(l))targets.set('drill/'+l.id+'/'+skill,l.track)
for(const g of grammar)targets.set('grammatik/'+g.id,g.track)
for(const t of talks)targets.set('vortrag/'+t.id,t.track)
for(const d of dialogs)for(const role of ['a','b'])targets.set('dialog/'+d.lesson+'/'+role,findLesson(d.lesson)!.track)
for(const a of articles)targets.set('lesen/'+a.id,a.track)
for(const b of broadcasts)targets.set('radio/'+b.id,radioLesson(b).track)
for(const t of sqlExercises)targets.set('sql/'+t.id,findLesson(t.lesson)!.track)
for(const t of yamlTasks)targets.set('yaml/'+t.id,findLesson(t.lesson)!.track)
for(const t of jsTasks)targets.set('js/'+t.id,findLesson(jsLessons[t.id])!.track)
for(const t of gitTasks)targets.set('git/'+t.id,findLesson(gitLessons[t.id])!.track)

for(const track of trackKeys)test(track+' · every task exists in the correct track',()=>{
  for(const chapter of courses[track])for(const {path} of chapter.steps){
    assert.equal(targets.get(path),track,chapter.id+' · '+path)
    assert.ok(activity(path),path)
  }
})
