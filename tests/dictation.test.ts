import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons } from '../src/content'
import { compareDictation, createReviewTracker, wordCount } from '../src/dictationLogic'

test('Punctuation, whitespace and Unicode composition do not create dictation errors', () => {
  const result = compareDictation('„Schön!“, sagt sie. Café?', '  Scho\u0308n  sagt\nsie Cafe\u0301  ')
  assert.equal(result.correct, 4)
  assert.equal(result.total, 4)
  assert.deepEqual(result.errors, [])
  assert.equal(wordCount('!   — …'), 0)
  assert.equal(wordCount('Azure-Pipelines, Test 1'), 4)
})

test('Case is separate from umlauts, sharp s, and other spelling differences', () => {
  const result = compareDictation('Ich weiß, wo die Tür ist.', 'ich weiss wo die Tur ist')
  assert.deepEqual(result.errors.map(e => e.kind), ['case', 'different', 'different'])
  assert.deepEqual(result.errors.map(e => e.expected), ['Ich', 'weiß', 'Tür'])
  assert.equal(result.correct, 3)
})

test('A missed phrase and an extra phrase do not shift the remaining words', () => {
  const text = 'Wir gehen jetzt zum Markt und kaufen ganz bestimmt Brot.'
  const result = compareDictation('Wir gehen jetzt zu Fuß zum Markt und kaufen Brot.',text)
  assert.equal(result.correct, 8)
  assert.equal(result.total, 10)
  assert.equal(result.extra, 2)
  assert.deepEqual(result.errors.map(e => [e.kind,e.expected,e.actual]), [
    ['missing','zu Fuß',''], ['extra','','ganz bestimmt'],
  ])
  const [missing,extra] = result.errors
  assert.equal(missing.start,text.indexOf('zum'))
  assert.equal(missing.start,missing.end)
  assert.equal(text.slice(extra.start,extra.end),'ganz bestimmt')
})

test('A typo before a missing word is paired with the closest word', () => {
  const result = compareDictation('Ich gehe heute nach Hause.', 'Ich geh nach Hause.')
  assert.deepEqual(result.errors.map(e => [e.kind,e.expected]), [
    ['different','gehe'], ['missing','heute'],
  ])
})

test('Offsets match the original string even after combining accents, emoji and punctuation', () => {
  const text = '🙂 Scho\u0308n, du büst hier!'
  const {errors} = compareDictation('Schön, du bist hier geblieben!',text)
  assert.equal(text.slice(errors[0].start,errors[0].end),'büst')
  assert.equal(errors[1].start,text.indexOf('!'))
  assert.equal(errors[1].start,errors[1].end)
})

test('Empty submissions and repeated words retain every insertion and deletion', () => {
  const empty = compareDictation('Ja, genau.', '??')
  assert.equal(empty.errors[0].expected,'Ja genau')
  assert.equal(empty.correct,0)
  const extra = compareDictation('Er kommt.', 'Er er kommt heute.')
  assert.equal(extra.correct,2)
  assert.equal(extra.extra,2)
  assert.deepEqual(extra.errors.map(e => e.actual),['er','heute'])
  assert.equal(compareDictation('Ja, ja, klar.', 'Ja klar').correct,2)
  assert.equal(compareDictation('Komm bitte.', 'bitte').errors[0].start,0)
})

test('Each recording matches its own transcription exactly', () => {
  for (const lesson of lessons) {
    const result = compareDictation(lesson.listening,lesson.listening)
    assert.equal(result.correct,result.total,lesson.id)
    assert.equal(result.errors.length,0,lesson.id)
    assert.ok(result.total > 0,lesson.id)
  }
})

test('A tab credits only the first review per lesson, including after reload', () => {
  const keys = new Map<string,string>()
  const storage = () => ({
    getItem: (key:string) => keys.get(key) ?? null,
    setItem: (key:string,value:string) => { keys.set(key,value) },
  })
  const review = createReviewTracker(storage)
  assert.equal(review('alltag-01'),true)
  assert.equal(review('alltag-01'),false)
  assert.equal(review('code-01'),true)
  assert.equal(createReviewTracker(storage)('alltag-01'),false)
  assert.equal(createReviewTracker(() => { throw Error('unavailable') })('alltag-01'),true)
})

test('Blocked session storage still guards against duplicate credit inside the page', () => {
  const review = createReviewTracker(() => { throw Error('unavailable') })
  assert.equal(review('azure-03'),true)
  assert.equal(review('azure-03'),false)
})
