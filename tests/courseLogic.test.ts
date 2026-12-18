import test from 'node:test'
import assert from 'node:assert/strict'
import {
  activity, chapterPath, courses, inspect, nextChapter, nextLink, outcome, pendingStep,
  remember, selectChapter, setSentence, stepPath, totals,
} from '../src/courseLogic'
import { chapterTrack, isMode, sentenceLimit, validPosition, type Chapter, type CoursePosition } from '../src/routeTypes'
import { assess, creditSql, decode, initial, localDay, saveQuery, type State } from '../src/learning'
import { findLesson, steps, trackKeys } from '../src/content'
import { dialogs } from '../src/content/dialogs'
import { articles } from '../src/content/reader'
import { radioById } from '../src/content/radio'
import { gitTasks } from '../src/content/git'
import { jsTasks } from '../src/content/javascript'
import { sqlExercises } from '../src/content/sql'
import { yamlTasks } from '../src/content/yaml'
import { finishDialog } from '../src/dialogLogic'
import { creditGrammar } from '../src/grammarLogic'
import { answerReading, resetReading } from '../src/readerLogic'
import { radioEntry, updateRadio } from '../src/radioPractice'
import { finishTalk, outline } from '../src/talkPractice'
import { creditJs, draftFor as jsDraft, updateJs } from '../src/jsPractice'
import { creditGit, draftFor as gitDraft, updateGit } from '../src/gitPractice'
import { creditPipeline, savePipeline } from '../src/yamlWork'

const now = new Date(2028, 1, 29, 12)
const paths = courses.mix.flatMap(c => c.steps.map(step => step.path))
const first = (kind: string) => paths.find(path => path.startsWith(kind + '/'))!
const restore = (value: unknown) => decode(JSON.stringify(value))
const note = 'Wir haben die Änderung an zwei Beispielen geprüft und die Ergebnisse für das Team festgehalten.'

// Use the normal activity reducers. Course progress must be observable without
// an active course, any special course completion events or a second score log.
function practise(state: State, path: string, strong = true): State {
  const [kind, id, part] = path.split('/')
  switch (kind) {
    case 'drill': {
      const lesson = findLesson(id)!
      const skill = steps(lesson).find(k => k === part)
      assert.ok(skill, path)
      return assess(state, lesson, skill, strong, now)
    }
    case 'grammatik':
      return creditGrammar(state, id, strong ? 3 : 2, now)
    case 'lesen': {
      const article = articles.find(a => a.id === id)!
      return article.questions.reduce((s, q, i) => answerReading(s, article, i, {
        choice: q.correct, paragraph: !strong && i === 0 ? (q.paragraph + 1) % 5 : q.paragraph,
      }, now), resetReading(state, id))
    }
    case 'radio': {
      const episode = radioById(id)!
      const retry = updateRadio(state, episode, radioEntry(state, episode.id), {type: 'retry'}, now)
      const filled = episode.questions.reduce((s, q, i) => updateRadio(s, episode, radioEntry(s, episode.id), {
        type: 'choose', question: i, choice: !strong && i === 0 ? (q.correct + 1) % 3 : q.correct,
      }, now), retry)
      return updateRadio(filled, episode, radioEntry(filled, episode.id), {type: 'check'}, now)
    }
    case 'dialog': {
      const dialog = dialogs.find(d => d.lesson === id)!
      const role = part === 'a' ? 0 : 1
      return finishDialog(state, dialog, role, [0, 2, 4].map(i => ({
        index: i + role, text: dialog.lines[i + role].text, confident: strong || i !== 0,
      })), now)
    }
    case 'vortrag':
      return finishTalk(state, id, {seconds: 120, reply: 30, question: 1, marks: [true, true, true, strong]}, now)
    case 'sql': {
      const task = sqlExercises.find(t => t.id === id)!
      return creditSql(saveQuery(state, id, task.solution), id, task.solution, now)
    }
    case 'yaml': {
      const task = yamlTasks.find(t => t.id === id)!
      return creditPipeline(savePipeline(state, task, task.solution), task, task.solution, task.german.parts.map((_, i) => i), now)
    }
    case 'git': {
      const task = gitTasks.find(t => t.id === id)!
      const changed = updateGit(state, task.id, gitDraft(state, task.id), {commands: task.solution})
      const written = updateGit(changed, task.id, gitDraft(changed, task.id), {gap: task.language.answers[0], note})
      return creditGit(written, task, gitDraft(written, task.id), true, now)
    }
    case 'js': {
      const task = jsTasks.find(t => t.id === id)!
      const written = updateJs(state, task, jsDraft(state, task), {source: task.solution, gap: task.language.answers[0], note})
      return creditJs(written, task, jsDraft(written, task), true, [true, true], now)
    }
    default: throw Error('Unsupported activity ' + path)
  }
}

function finishChapter(state: State, chapter: Chapter) {
  return chapter.steps.reduce((s, step) => practise(s, step.path), state)
}

test('Unsubmitted answers, drafts, missed flags and stale lab results do not count as practice', () => {
  const drill = first('drill').slice('drill/'.length)
  const article = articles.find(a => first('lesen') === 'lesen/' + a.id)!
  const episode = radioById(first('radio').split('/')[1])!
  const js = jsTasks.find(t => first('js') === 'js/' + t.id)!
  const git = gitTasks.find(t => first('git') === 'git/' + t.id)!
  const sql = sqlExercises.find(t => first('sql') === 'sql/' + t.id)!
  const yaml = yamlTasks.find(t => first('yaml') === 'yaml/' + t.id)!
  let state = outline({...initial(), missed: {[drill]: true}}, first('vortrag').split('/')[1], 0, note)
  state = answerReading(state, article, 0, {choice: 0, paragraph: 0}, now)
  for (const question of [0, 1, 2]) {
    state = updateRadio(state, episode, radioEntry(state, episode.id), {type: 'choose', question, choice: 1}, now)
  }
  const edited = updateJs(state, js, jsDraft(state, js), {source: js.solution, gap: js.language.answers[0], note})
  state = creditJs(updateJs(edited, js, jsDraft(edited, js), {source: js.starter}), js, jsDraft(edited, js), true, [true, true], now)
  state = updateGit(state, git.id, gitDraft(state, git.id), {commands: git.solution})
  state = creditSql(saveQuery(state, sql.id, sql.starter), sql.id, sql.solution, now)
  state = creditPipeline(savePipeline(state, yaml, yaml.starter), yaml, yaml.solution, yaml.german.parts.map((_, i) => i), now)
  const loaded = restore(state)
  assert.deepEqual(totals(loaded, 'mix'), {done: 0, total: 72, chapters: 0, weak: 0})
  assert.deepEqual(loaded.days, {})
  assert.equal(outcome(loaded, 'unknown/step'), 'open')
})

test('Imperfect work receives credit and can improve without completing another step', () => {
  for (const kind of ['drill', 'grammatik', 'dialog', 'lesen', 'radio', 'vortrag']) {
    const path = first(kind)
    const weak = restore(practise(initial(), path, false))
    assert.equal(outcome(weak, path), 'review', path)
    assert.deepEqual(totals(weak, 'mix'), {done: 1, total: 72, chapters: 0, weak: 1}, path)
    const better = restore(practise(weak, path))
    assert.equal(outcome(better, path), 'practised', path)
    assert.deepEqual(totals(better, 'mix'), {done: 1, total: 72, chapters: 0, weak: 0}, path)
    // Radio and reading retain the best result. The other activities have
    // their own rules for which attempt goes into the persistent record.
    if (['lesen', 'radio'].includes(kind)) {
      assert.equal(outcome(practise(better, path, false), path), 'practised')
    }
    if (['vortrag', 'grammatik', 'drill'].includes(kind)) {
      assert.equal(outcome(practise(better, path, false), path), 'review')
    }
  }
})

test('Dialogue roles are independent and an incomplete attempt cannot unlock either role', () => {
  const id = first('dialog').split('/')[1]
  const dialog = dialogs.find(d => d.lesson === id)!
  const a = 'dialog/' + id + '/a'
  const b = 'dialog/' + id + '/b'
  const partial = finishDialog(initial(), dialog, 0, [{index: 0, text: 'Gerne.', confident: true}], now)
  assert.equal(outcome(partial, a), 'open')
  const state = practise(partial, b, false)
  assert.equal(outcome(state, a), 'open')
  assert.equal(outcome(state, b), 'review')
  const both = restore(practise(state, a))
  assert.equal(outcome(both, a), 'practised')
  assert.equal(outcome(both, b), 'review')
})

test('Older lab credits survive a later edit, even without any course metadata', () => {
  const task = sqlExercises.find(t => first('sql') === 'sql/' + t.id)!
  const path = 'sql/' + task.id
  const credited = practise(initial(), path)
  const older = saveQuery(credited, task.id, task.starter)
  const restored = restore(older)
  assert.equal(restored.course, undefined)
  assert.equal(restored.courseSentences, undefined)
  assert.equal(outcome(restored, path), 'practised')
  assert.deepEqual(restored, older)
})

test('Pending steps honor the cursor, skip finished work, wrap over gaps and close on a weak result', () => {
  const c = courses.mix.find(chapter => chapter.steps.some(step => step.path.startsWith('drill/')))!
  const weak = c.steps.findIndex(step => step.path.startsWith('drill/'))
  const cursor = (weak + 1) % 4
  const next = (weak + 2) % 4
  const last = (weak + 3) % 4
  let state = remember(initial(), {mode: 'mix', chapter: c.id, index: cursor})
  assert.equal(pendingStep(state, c), cursor)
  assert.equal(nextLink(state, 'mix', c), '#kurs/mix/' + c.id + '/' + (cursor + 1))
  state = practise(state, c.steps[cursor].path)
  assert.equal(pendingStep(restore(state), c), next)
  assert.equal(pendingStep(state, c, last), weak)
  state = practise(practise(state, c.steps[last].path), c.steps[next].path)
  assert.equal(pendingStep(state, c, weak), weak)
  assert.equal(nextLink(state, 'mix', c, next), stepPath('mix', c, weak))
  state = practise(state, c.steps[weak].path, false)
  assert.deepEqual(inspect(state, c), {
    marks: c.steps.map((_, i) => i === weak ? 'review' : 'practised'), count: 4, complete: true, weak: 1,
  })
  assert.deepEqual(totals(state, chapterTrack(c.id)), {done: 4, total: 24, chapters: 1, weak: 1})
  assert.equal(pendingStep(state, c), -1)
  assert.equal(nextLink(state, 'mix', c, last), chapterPath('mix', c) + '/ziel')
})

test('An explicit chapter wins, compatible cursors resume and foreign tracks start at their own first gap', () => {
  const [firstCode, saved, following] = courses.code
  const [other] = courses.azure
  const state = remember({...initial(), focus: 'azure'}, {mode: 'mix', chapter: saved.id, index: 3})
  assert.equal(selectChapter(state, 'code'), saved)
  assert.equal(selectChapter(state, 'mix', 'missing'), saved)
  assert.equal(selectChapter(state, 'code', other.id), saved)
  assert.equal(selectChapter(state, 'azure'), other)
  assert.equal(pendingStep(state, other), 0)
  const finished = finishChapter(state, saved)
  assert.equal(selectChapter(finished, 'code'), following)
  assert.equal(selectChapter(finished, 'code', saved.id), saved)
  assert.equal(nextChapter(finished, 'code'), firstCode)
  assert.equal(selectChapter(finished, 'mix'), courses.mix[courses.mix.indexOf(saved) + 1])
  const back = remember(finished, {mode: 'code', chapter: firstCode.id, index: 1})
  assert.equal(selectChapter(back, 'mix'), firstCode)
  assert.equal(pendingStep(back, firstCode), 1)
})

test('nextChapter wraps past skipped work without returning the current unfinished chapter', () => {
  const list = courses.azure
  const gap = list[1]
  const last = list[list.length - 1]
  const partial = list.filter(c => c !== gap).reduce(finishChapter, initial())
  assert.equal(nextChapter(partial, 'azure', last), gap)
  assert.equal(nextChapter(partial, 'azure', gap), undefined)
  assert.equal(selectChapter(remember(partial, {mode: 'azure', chapter: last.id, index: 3}), 'azure'), gap)
  assert.equal(nextChapter(partial, 'mix', last), courses.alltag[0])
  const full = finishChapter(partial, gap)
  assert.equal(selectChapter(full, 'azure'), list[0])
  assert.equal(selectChapter(remember(full, {mode: 'azure', chapter: last.id, index: 3}), 'azure'), last)
})

test('Every real step is reachable and counts once across mixed and focused paths, including after restore', () => {
  let state = initial()
  let done = 0
  for (const c of courses.mix) {
    assert.equal(selectChapter(state, 'mix'), c)
    for (const [i, step] of c.steps.entries()) {
      assert.ok(activity(step.path), step.path)
      assert.equal(pendingStep(state, c), i)
      assert.equal(outcome(state, step.path), 'open', step.path)
      state = practise(state, step.path)
      assert.equal(outcome(state, step.path), 'practised', step.path)
      assert.equal(totals(state, 'mix').done, ++done)
    }
    assert.equal(inspect(state, c).complete, true)
    assert.equal(totals(state, 'mix').chapters, done / 4)
  }
  const full = restore(state)
  assert.deepEqual(full.days, {[localDay(now)]: 72})
  assert.deepEqual(totals(full, 'mix'), {done: 72, weak: 0, chapters: 18, total: 72})
  assert.equal(nextChapter(full, 'mix'), undefined)
  for (const mode of trackKeys) {
    assert.deepEqual(totals(full, mode), {done: 24, weak: 0, chapters: 6, total: 24})
    assert.equal(nextChapter(full, mode), undefined)
  }
  assert.deepEqual(full, state)
})

test('Remembering a position and editing a transfer sentence are immutable and never award exercise credit', () => {
  const before = initial()
  const pos: CoursePosition = {mode: 'mix', chapter: 'code-6', index: 3}
  const saved = remember(before, pos)
  assert.equal(remember(saved, {...pos}), saved)
  assert.equal(remember(saved, {...pos, mode: 'azure'}), saved)
  assert.equal(remember(saved, {...pos, index: 4}), saved)
  const focused = remember(saved, {...pos, mode: 'code'})
  pos.index = 0
  assert.deepEqual(saved.course, {mode: 'mix', chapter: 'code-6', index: 3})
  assert.equal(focused.course?.mode, 'code')
  const value = 'ä'.repeat(sentenceLimit)
  const written = setSentence(focused, pos.chapter, value)
  assert.equal(setSentence(written, pos.chapter, value), written)
  assert.equal(setSentence(written, pos.chapter, value + 'x'), written)
  assert.equal(setSentence(written, 'code-7', 'Nein'), written)
  const two = setSentence(written, 'alltag-1', 'Könnten Sie mir bitte helfen?')
  const next = setSentence(two, pos.chapter, '')
  assert.equal(setSentence(next, pos.chapter, ''), next)
  assert.deepEqual(next.courseSentences, {'alltag-1': 'Könnten Sie mir bitte helfen?'})
  assert.deepEqual(written.courseSentences, {'code-6': value})
  assert.deepEqual(restore(two), two)
  assert.deepEqual(before, initial())
  assert.deepEqual(two.days, {})
  assert.deepEqual(totals(two, 'mix'), {done: 0, weak: 0, chapters: 0, total: 72})
})

test('Backup validation rejects impossible mode, chapter and step combinations, and malformed sentence maps', () => {
  const pos = {mode: 'code', chapter: 'code-1', index: 0}
  for (const mode of ['mix', ...trackKeys]) assert.equal(isMode(mode), true)
  for (const course of [
    null, false, [], {}, 'code-1', {...pos, extra: true}, {mode: 'mix', chapter: 'code-1'},
    ...['azure', 'CODE', 'other', 0, null].map(mode => ({...pos, mode})),
    ...['code-0', 'code-7', 'code-01', 'mix-1', 'code-1/1', '__proto__', ['code-1'], null].map(chapter => ({...pos, chapter})),
    ...[-1, 4, 1.5, '2', null, false].map(index => ({...pos, index})),
  ]) {
    assert.equal(validPosition(course), false, JSON.stringify(course))
    assert.throws(() => restore({...initial(), course}), /Ungültige Sicherung/)
  }
  for (const courseSentences of [
    null, false, 'Text', [], {'azure-7': 'Text'}, {'code-1': 42}, {'alltag-3': ['Text']},
    {'code-1': 'x'.repeat(sentenceLimit + 1)}, {['__proto__']: 'Text'}, {constructor: 'Text'},
  ]) {
    assert.throws(() => restore({...initial(), courseSentences}), /Ungültige Sicherung/)
  }
})
