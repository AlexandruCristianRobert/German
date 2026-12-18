import test from 'node:test'
import assert from 'node:assert/strict'
import { deck, findLesson, lessons, trackKeys } from '../src/content'
import { broadcasts, radioLesson } from '../src/content/radio'
import { talks } from '../src/content/talks'
import { incidents } from '../src/content/incidents'
import { jsTasks } from '../src/content/javascript'
import { jsLessons } from '../src/jsTypes'
import { gitTasks } from '../src/content/git'
import { grammar } from '../src/content/grammar'
import { dialogs } from '../src/content/dialogs'
import { articles } from '../src/content/reader'
import { shadow } from '../src/content/shadow'
import { sqlExercises } from '../src/content/sql'
import { puzzles } from '../src/content/syntax'
import { yamlTasks } from '../src/content/yaml'
import { initial } from '../src/learning'
import { challenges as pipelines } from '../src/pipelineLogic'
import { practiceIndex, type PracticeKind } from '../src/practiceIndex'
import { question, recallBatch } from '../src/recallLogic'
import { shadowQueue } from '../src/shadowPractice'
import { makeRound } from '../src/syntaxLogic'
import type { Track } from '../src/types'
import { challenges as workshop } from '../src/workshopLogic'

const byId = new Map(practiceIndex.map(item => [item.id, item]))
const now = new Date(2027, 0, 4, 12)
const lower = (s: string) => s.normalize('NFC').toLocaleLowerCase('de')

function verify(kind: PracticeKind, target: string, track: Track, title?: string) {
  const id = kind + ':' + target
  const item = byId.get(id)
  assert.ok(item, 'Missing activity ' + id)
  assert.equal(item.kind, kind)
  assert.equal(item.track, track)
  const href = kind === 'writing' ? '#drill/' + target + '/writing'
    : kind === 'context' ? '#words/context/' + target : '#' + kind + '/' + target
  assert.equal(item.href, href)
  if (title) assert.equal(item.title, title)
  return item
}

test('every activity has a unique direct link, a short label and normalized searchable text', () => {
  const counts: Record<PracticeKind, number> = {
    einsatz:incidents.length,vortrag:talks.length,radio:broadcasts.length,git:gitTasks.length,js:jsTasks.length,grammatik:grammar.length, lesen: articles.length, dialog: dialogs.length, shadow: Object.keys(shadow).length,
    syntax: puzzles.length, dictation: lessons.length, writing: lessons.length, context: lessons.length,
    sql: sqlExercises.length, yaml: yamlTasks.length, workshop: workshop.length, pipelines: pipelines.length,
  }
  assert.equal(practiceIndex.length, Object.values(counts).reduce((a, b) => a + b, 0))
  assert.equal(byId.size, practiceIndex.length)
  assert.equal(new Set(practiceIndex.map(item => item.href)).size, practiceIndex.length)
  assert.equal(new Set(practiceIndex.map(item => item.title)).size, practiceIndex.length)
  for(const t of talks)verify('vortrag',t.id,t.track,t.title)
  for(const b of broadcasts)verify('radio',b.id,radioLesson(b).track,b.title)
  for (const [kind, count] of Object.entries(counts)) {
    assert.equal(practiceIndex.filter(item => item.kind === kind).length, count, kind)
  }
  for (const item of practiceIndex) {
    assert.ok(trackKeys.includes(item.track))
    assert.ok(item.title.trim() && item.title.length <= 48, item.id)
    assert.ok(item.description.trim() && item.description.length <= 96, item.id)
    assert.doesNotMatch(item.description, /___|\n|undefined|<[^>]+>/u)
    assert.equal(item.keywords, lower(item.keywords.trim().replace(/\s+/gu, ' ')))
    for (const text of [item.title, item.description, item.kind, item.track]) {
      assert.ok(item.keywords.includes(lower(text)), item.id + ' missing ' + text)
    }
  }
})

test('each lesson opens the intended dictation, written assignment and six-card vocabulary round', () => {
  for (const lesson of lessons) {
    const { id, track, title } = lesson
    const listening = verify('dictation', id, track)
    const assignment = verify('writing', id, track)
    const words = verify('context', id, track, title)
    assert.ok(listening.keywords.includes(lower(title)))
    assert.ok(assignment.keywords.includes(lower(title)))
    assert.ok(!listening.keywords.includes(lower(lesson.listening)))
    assert.ok(!assignment.keywords.includes(lower(lesson.writing.model)))

    // Vocabulary accepts a lesson, a single card, or a track as its scope.
    const scope = words.href.split('/')[2]
    const cards = deck.filter(c => c.lesson.id === scope || c.id === scope || c.lesson.track === scope)
    const round = recallBatch(cards, initial(), now.getTime())
    assert.equal(round.length, 6)
    assert.deepEqual(round.map(c => c.de), lesson.words.map(w => w.de))
    for (const card of round) {
      assert.equal(card.lesson, lesson)
      assert.ok(words.keywords.includes(lower(card.de)))
      assert.ok(words.keywords.includes(lower(card.en)))
      assert.ok(!words.keywords.includes(lower(question(card).sentence)))
    }
  }
})

test('syntax and speaking links open the requested exercise even if the scheduler would prioritize another one', () => {
  const state = initial()
  const early = { due: now.getTime() + 60_000, day: '2027-01-04', level: 2 }
  for (const { id, track } of lessons) {
    const puzzle = puzzles.find(p => p.id === id)!
    const syntax = verify('syntax', id, track, puzzle.topic)
    const speech = verify('shadow', id, track)
    const withHistory = { ...state, syntax: { [id]: early }, shadow: { [id]: early } }
    const queue = makeRound(puzzles, withHistory, track, now.getTime(), syntax.href.split('/')[1])
    assert.equal(queue[0], puzzle)
    assert.equal(shadowQueue(withHistory, speech.href.split('/')[1], now)[0].id, id)
    assert.equal(shadow[id].lines.length, 3)
    assert.ok(!syntax.keywords.includes(lower(puzzle.parts.join(' '))))
    assert.ok(!speech.keywords.includes(lower(shadow[id].lines.join(' '))))
  }
})

test('article and dialogue titles, tracks and addresses match the source material without model answers', () => {
  for (const a of articles) {
    const item = verify('lesen', a.id, a.track, a.title)
    assert.ok(item.keywords.includes(lower(a.genre)))
    assert.ok(!item.keywords.includes(lower(a.writing.model)))
    assert.ok(!a.questions.some(q => item.keywords.includes(lower(q.why))))
  }
  for (const d of dialogs) {
    const item = verify('dialog', d.lesson, findLesson(d.lesson)!.track, d.title)
    assert.ok(d.roles.every(r => item.keywords.includes(lower(r))))
    assert.ok(!d.lines.some(line => item.keywords.includes(lower(line.text))))
  }
})

test('technical labs use their native target keys and linked course tracks', () => {
  for (const task of incidents) {
    const entry=verify('einsatz',task.id,findLesson(task.lesson)!.track,task.title)
    assert.ok(!entry.keywords.includes(lower(task.model)))
  }
  for (const task of jsTasks) {
    const item=verify('js',task.id,findLesson(jsLessons[task.id])!.track,task.title)
    assert.ok(item.keywords.includes(lower(task.skill)))
    assert.ok(!item.keywords.includes(lower(task.solution)))
  }
  for (const task of sqlExercises) {
    const item = verify('sql', task.id, findLesson(task.lesson)!.track, task.title)
    assert.ok(item.keywords.includes(lower(task.concept)))
    assert.ok(!item.keywords.includes(lower(task.solution)))
  }
  for (const task of yamlTasks) {
    const item = verify('yaml', task.id, findLesson(task.lesson)!.track, task.title)
    assert.ok(item.keywords.includes(task.kind))
    assert.ok(!item.keywords.includes(lower(task.solution)))
  }
  for (const task of workshop) {
    const item = verify('workshop', task.lesson, findLesson(task.lesson)!.track, task.title)
    assert.ok(item.keywords.includes(lower(task.language)))
  }
  for (const task of pipelines) {
    const item = verify('pipelines', task.id, findLesson(task.lesson)!.track, task.title)
    assert.ok(item.keywords.includes(lower(task.short)))
  }
})

test('topic terms cover workplace vocabulary, grammar, technology names and German characters', () => {
  for (const [id, ...terms] of [
    ['lesen:barrierefrei', 'Barrierefreiheit', 'Tastatur', 'Accessibility'],
    ['dialog:alltag-02', 'Reklamation', 'Spedition'],
    ['syntax:alltag-01', 'Relativsatz', 'Präposition'],
    ['shadow:code-08', 'C#', 'LINQ', 'Aussprache'],
    ['context:code-10', 'Müller', 'Unicode', 'Schreibweise'],
    ['dictation:azure-11', 'GitHub Actions', 'OIDC', 'AZ-400'],
    ['writing:alltag-07', 'Leserbrief', 'Lokalzeitung'],
    ['sql:kino-belegung', 'LEFT JOIN', 'Kinosäle'],
    ['yaml:mixed-push', 'Pfadfilter', 'Branches'],
    ['workshop:code-07', 'Python', 'Sperrliste'],
    ['pipelines:reports', 'PublishTestResults', 'Testberichte'],
  ]) {
    for (const term of terms) assert.ok(byId.get(id)?.keywords.includes(lower(term)), id + ' missing ' + term)
  }
})

test('grammar tags stay with the relevant puzzle while CI/CD and printer searches include the related exercises', () => {
  const grammar = practiceIndex.filter(item => item.keywords.includes('konjunktiv'))
  assert.ok(grammar.every(item => item.kind === 'syntax'||item.id.startsWith('grammatik:')&&item.id.includes('-konjunktiv-')))
  assert.equal(grammar.filter(item=>item.kind==='grammatik').length,6)
  for (const id of ['alltag-04', 'alltag-08', 'code-06', 'azure-06', 'azure-09']) {
    assert.ok(grammar.some(item => item.id === 'syntax:' + id), id)
  }
  assert.ok(byId.get('syntax:code-12')?.keywords.includes('konditionalsatz'))
  assert.ok(!byId.get('syntax:code-12')?.keywords.includes('konjunktiv'))
  assert.ok(byId.get('lesen:paket')?.keywords.includes('drucker'))
  for (const item of practiceIndex.filter(item => item.kind === 'pipelines' || item.kind === 'yaml')) {
    assert.ok(item.keywords.includes('ci/cd'), item.id)
  }
})
