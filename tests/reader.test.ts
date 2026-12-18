import test from 'node:test'
import assert from 'node:assert/strict'
import { trackKeys } from '../src/content'
import { articles } from '../src/content/reader'
import { initial, decode, localDay, type State } from '../src/learning'
import {
  answerReading, draftSummary, finishSummary, logFor, pinReaderWord,
  points, readingPrompt, resetReading, wordCount,
} from '../src/readerLogic'
import { articleClip, articleIds, summaryLimit, type Article, type ReaderReply } from '../src/readerTypes'

const [first, other] = articles
const { id } = first
const tonight = new Date(2026, 11, 31, 23, 58)
const tomorrow = new Date(2027, 0, 1, 0, 2)
const today = localDay(tonight)
const nextDay = localDay(tomorrow)
const checked = [true, true, true]
const restore = (state: State) => decode(JSON.stringify(state))

function answer(article: Article, index: number, correct = true): ReaderReply {
  const q = article.questions[index]
  return correct ? { choice: q.correct, paragraph: q.paragraph }
    : { choice: (q.correct + 1) % q.choices.length, paragraph: (q.paragraph + 1) % article.paragraphs.length }
}

function complete(state = initial(), date = tonight, correct = true, article = first): State {
  return article.questions.reduce((s, _, i) => answerReading(s, article, i, answer(article, i, correct), date), state)
}

test('the catalogue covers three paths and nine distinct articles with 45 addressable narration clips', () => {
  assert.equal(articles.length, 9)
  assert.deepEqual(articles.map(a => a.id).sort(), [...articleIds].sort())
  assert.equal(new Set(articleIds).size, 9)
  for (const track of trackKeys) assert.equal(articles.filter(a => a.track === track).length, 3)
  const files = new Set<string>()
  for (const a of articles) {
    assert.match(a.id, /^[a-z]+$/u)
    assert.ok(a.title.trim() && a.genre.trim() && a.teaser.trim())
    assert.equal(a.paragraphs.length, 5)
    for (const [i, text] of a.paragraphs.entries()) {
      const file = articleClip(a.id, i)
      files.add(file)
      assert.equal(file, 'lese-' + a.id + '-' + i + '.mp3')
      const count = wordCount(text)
      assert.ok(count >= 45 && count <= 65, file + ' has ' + count + ' words')
      assert.doesNotMatch(text, /\d/u)
    }
    const model = wordCount(a.writing.model)
    assert.ok(model >= 55 && model <= 85, a.id + ' model has ' + model + ' words')
    assert.match(a.writing.task, /55 bis 85|fünfundfünfzig bis fünfundachtzig/u)
    assert.equal(new Set(a.writing.checks).size, 3)
    assert.ok(a.writing.checks.every(c => c.startsWith('Ich ')))
  }
  assert.equal(files.size, 45)
})

test('glossary expressions each have one exact, non-overlapping location for highlighting and cloze practice', () => {
  const seen = new Set<string>()
  for (const a of articles) {
    const text = a.paragraphs.join('\n')
    assert.equal(a.words.length, 5)
    const spans = a.words.map(({ phrase, meaning, en }) => {
      assert.ok(phrase.trim() && meaning.trim() && en.trim())
      const key = phrase.normalize('NFC').toLocaleLowerCase('de')
      assert.ok(!seen.has(key), 'Repeated glossary entry in ' + a.id + ' at ' + phrase)
      seen.add(key)
      assert.ok(phrase.length <= 140 && phrase.trim() === phrase)
      assert.equal(a.paragraphs.filter(p => p.includes(phrase)).length, 1, phrase)
      const start = text.indexOf(phrase)
      assert.equal(start, text.lastIndexOf(phrase), phrase)
      return { start, end: start + phrase.length, phrase }
    }).sort((a, b) => a.start - b.start)
    for (let i = 1; i < spans.length; i++) {
      assert.ok(spans[i - 1].end <= spans[i].start, 'Overlapping expression in ' + a.id + ' at ' + spans[i].phrase)
    }
  }
})

test('each question has three different options and an exact quotation from its own evidence paragraph', () => {
  for (const a of articles) {
    assert.equal(a.questions.length, 3)
    assert.equal(new Set(a.questions.map(q => q.paragraph)).size, 3)
    assert.equal(new Set(a.questions.map(q => q.correct)).size, 3)
    for (const q of a.questions) {
      assert.ok(q.prompt.trim() && q.why.trim() && q.quote.trim())
      assert.equal(q.choices.length, 3)
      assert.equal(new Set(q.choices.map(c => c.trim().toLocaleLowerCase('de'))).size, 3)
      assert.ok(q.choices.every(c => c.trim()) && q.choices[q.correct])
      assert.ok(a.paragraphs[q.paragraph]?.includes(q.quote), a.id + ' / ' + q.quote)
      assert.equal(a.paragraphs.join('\n').split(q.quote).length, 2, q.quote)
    }
  }
})

test('word counting keeps compounds and German apostrophes together and ignores punctuation', () => {
  assert.equal(wordCount(' \n…?! — '), 0)
  assert.equal(wordCount('„Grüße aus Köln!“'), 3)
  assert.equal(wordCount('„Grüße aus Köln!“'.normalize('NFD')), 3)
  assert.equal(wordCount("B2-Niveau, E-Mail, geht’s, gibt's."), 4)
  assert.equal(wordCount('Kurs\nDatum\tÜbung'), 3)
})

test('choice and paragraph score independently and each article credits only the completed set', () => {
  let state = initial()
  for (const [index, a] of articles.entries()) {
    const right = answer(a, 0)
    const wrong = answer(a, 0, false)
    assert.equal(points(a, []), 0)
    assert.equal(points(a, [wrong]), 0)
    assert.equal(points(a, [{ ...right, choice: wrong.choice }]), 1)
    assert.equal(points(a, [{ ...right, paragraph: wrong.paragraph }]), 1)
    assert.equal(points(a, [right]), 2)
    state = complete(state, tonight, true, a)
    const entry = logFor(state, a.id)
    assert.equal(entry.best, 6)
    assert.equal(entry.readDay, today)
    assert.equal(points(a, entry.responses), 6)
    assert.equal(state.days[today], index + 1)
  }
  assert.deepEqual(restore(state), state)
})

test('partial sessions survive backup, invalid and duplicate turns cannot skip a question or change an answer', () => {
  const state = initial()
  const right = answer(first, 0)
  for (const n of [-1, 0.5, 5, NaN]) {
    assert.equal(answerReading(state, first, 0, { ...right, choice: n }, tonight), state)
    assert.equal(answerReading(state, first, 0, { ...right, paragraph: n }, tonight), state)
  }
  assert.equal(answerReading(state, first, 0, { ...right, choice: 3 }, tonight), state)
  assert.equal(answerReading(state, first, 1, answer(first, 1), tonight), state)
  const started = answerReading(state, first, 0, right, tonight)
  assert.equal(answerReading(started, first, 0, answer(first, 0, false), tonight), started)
  assert.equal(answerReading(started, first, 2, answer(first, 2), tonight), started)
  const resumed = answerReading(restore(started), first, 1, answer(first, 1, false), tonight)
  assert.equal(resetReading(resumed, id), resumed)
  assert.deepEqual(resumed.days, {})
  assert.deepEqual(logFor(resumed, id), { draft: '', pinned: [], responses: [right, answer(first, 1, false)] })
  const finished = answerReading(restore(resumed), first, 2, answer(first, 2), tomorrow)
  assert.equal(logFor(finished, id).best, 4)
  assert.deepEqual(finished.days, { [nextDay]: 1 })
  assert.equal(answerReading(finished, first, 2, answer(first, 2), tomorrow), finished)
  assert.equal(answerReading(finished, first, 3, right, tomorrow), finished)
  assert.deepEqual(state, initial())
})

test('reset preserves saved phrases, writing and best score while repeat credit follows local calendar days', () => {
  let state = complete(initial(), tonight, false)
  assert.equal(logFor(state, id).best, 0)
  state = pinReaderWord(state, first, 4)
  state = draftSummary(state, id, first.writing.model)
  state = finishSummary(state, first, first.writing.model, checked, tonight)
  assert.deepEqual(state.days, { [today]: 2 })
  const replay = restore(resetReading(state, id))
  assert.deepEqual(logFor(replay, id), { ...logFor(state, id), responses: [] })
  assert.equal(finishSummary(replay, first, first.writing.model, checked, tomorrow), replay)
  const improved = complete(replay)
  assert.equal(logFor(improved, id).best, 6)
  assert.deepEqual(improved.days, state.days)
  const later = complete(resetReading(improved, id), tomorrow, false)
  assert.equal(points(first, logFor(later, id).responses), 0)
  assert.equal(logFor(later, id).best, 6)
  assert.equal(logFor(later, id).readDay, nextDay)
  assert.equal(logFor(later, id).writingDay, today)
  assert.deepEqual(later.days, { [today]: 2, [nextDay]: 1 })
  assert.deepEqual(restore(later), later)
})

test('pinning toggles only the selected expression and never earns exercise credit', () => {
  const original = initial()
  for (const index of [-1, 1.5, 5, NaN]) assert.equal(pinReaderWord(original, first, index), original)
  let state = first.words.reduce((s, _, index) => pinReaderWord(s, first, index), original)
  state = pinReaderWord(restore(state), other, 1)
  state = pinReaderWord(state, first, 1)
  assert.deepEqual(logFor(state, id).pinned, [0, 2, 3, 4])
  assert.deepEqual(logFor(state, other.id).pinned, [1])
  assert.deepEqual(logFor(original, id).pinned, [])
  assert.deepEqual(state.days, {})
})

test('unknown article IDs cannot create unreadable summary backups', () => {
  const state = draftSummary(initial(), id, 'Mein Entwurf')
  for (const unknown of ['', 'missing', 'constructor', '__proto__']) {
    assert.equal(draftSummary(state, unknown, 'Unbekannter Text'), state)
  }
  assert.deepEqual(restore(state), state)
})

test('summary credit requires 55 to 85 words inclusive, including decomposed German umlauts', () => {
  const state = complete()
  for (const count of [54, 55, 85, 86]) {
    const text = ('Eintrag '.repeat(count - 1) + 'Grüße.').normalize('NFD')
    assert.equal(wordCount(text), count)
    const draft = draftSummary(state, id, text)
    const result = finishSummary(draft, first, text, checked, tonight)
    if (count === 54 || count === 86) {
      assert.equal(result, draft)
    } else {
      assert.equal(logFor(result, id).writingDay, today)
      assert.deepEqual(result.days, { [today]: 2 })
    }
  }
})

test('summary credit requires a finished reading, the current saved text and three explicit checks', () => {
  const text = first.writing.model
  const draft = draftSummary(initial(), id, text)
  assert.equal(finishSummary(draft, first, text, checked, tonight), draft)
  assert.equal(draftSummary(draft, id, 'x'.repeat(summaryLimit + 1)), draft)
  const limit = draftSummary(draft, id, 'x'.repeat(summaryLimit))
  assert.equal(logFor(restore(limit), id).draft.length, summaryLimit)
  const ready = complete(draft)
  const edited = draftSummary(ready, id, text + ' Nachtrag.')
  assert.equal(finishSummary(edited, first, text, checked, tonight), edited)
  for (const checks of [[], [true, true], [true, false, true], [...checked, true], new Array<boolean>(3)]) {
    assert.equal(finishSummary(ready, first, text, checks, tonight), ready)
  }
  const done = finishSummary(ready, first, text, checked, tonight)
  assert.equal(finishSummary(done, first, text, checked, tonight), done)
  const next = finishSummary(restore(done), first, text, checked, tomorrow)
  assert.deepEqual(next.days, { [today]: 2, [nextDay]: 1 })
  assert.equal(logFor(next, id).writingDay, nextDay)
  assert.equal(logFor(next, id).draft, text)
})

test('backup validation rejects unknown articles, malformed answers, pins, drafts, results and inconsistent dates', () => {
  const blank = logFor(initial(), id)
  const valid = logFor(complete(), id)
  const replies = valid.responses
  const fail = (reader: unknown) =>
    assert.throws(() => decode(JSON.stringify({ ...initial(), reader })), /Ungültige Sicherung/)
  for (const reader of [null, [], 17, { missing: blank }, { [id]: null }, { [id]: {} }]) fail(reader)
  for (const malformed of [
    { ...blank, draft: null }, { ...blank, draft: 'x'.repeat(summaryLimit + 1) },
    { ...blank, notes: 'unexpected' }, { ...blank, pinned: {} }, { ...blank, responses: 'none' },
    ...[[0, 0], [5], [-1], [1.5], ['4'], [0, 1, 2, 3, 4, 5]].map(pinned => ({ ...blank, pinned })),
    ...[null, {}, { choice: 3, paragraph: 0 }, { choice: 0, paragraph: 5 }, { choice: '1', paragraph: 1 },
      { choice: 0, paragraph: -1 }, { choice: 0, paragraph: 0.5 }, { ...replies[0], note: 'extra' }]
      .map(value => ({ ...blank, responses: [value] })),
    { ...valid, responses: [...replies, replies[0]] }, { ...blank, responses: replies },
    { ...blank, readDay: today }, { ...blank, best: 0 }, { ...blank, writingDay: today },
    { ...valid, readDay: '2026-02-29' }, { ...valid, writingDay: 'not a date' },
    ...[-1, 7, 2.5, '4'].map(best => ({ ...valid, best })),
  ]) fail({ [id]: malformed })
  assert.deepEqual(restore(initial()), initial())
})

test('discussion and summary prompts contain only the selected source and fit the tutor editor', () => {
  const draft = 'Meine persönliche Fassung.\n'.padEnd(summaryLimit, 'ü')
  for (const a of articles) {
    const discussion = readingPrompt(a)
    const feedback = readingPrompt(a, draft)
    assert.equal(readingPrompt(a, ' \t\n'), discussion)
    assert.ok(!discussion.includes(a.writing.task) && !discussion.includes(draft))
    assert.ok(feedback.endsWith(draft))
    assert.equal(feedback.split(draft).length, 2)
    assert.ok(feedback.includes(a.writing.task) && a.writing.checks.every(c => feedback.includes(c)))
    for (const text of [discussion, feedback]) {
      assert.ok(text.includes(a.title) && text.includes(a.paragraphs.join('\n\n')))
      assert.ok(text.length <= 8_000)
      assert.ok(!text.includes(a.writing.model))
      assert.ok(!a.questions.some(q => text.includes(q.why)))
      assert.ok(!articles.some(other => other !== a && text.includes(other.paragraphs[0])))
    }
  }
})
