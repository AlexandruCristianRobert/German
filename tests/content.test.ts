import test from 'node:test'
import assert from 'node:assert/strict'
import { byTrack, deck, findLesson, lessons, skills, steps, studyGuide, trackKeys } from '../src/content'
import { normalize } from '../src/learning'

function nonempty(where: string, ...fields: string[]) {
  for (const field of fields) assert.ok(field.trim(), `Empty text in ${where}`)
}

function distinct(where: string, fields: string[]) {
  nonempty(where, ...fields)
  assert.equal(new Set(fields.map(normalize)).size, fields.length, `Duplicate in ${where}`)
}

test('All tracks and lesson steps can be reached by their stored identifiers', () => {
  for (const track of trackKeys) assert.ok(byTrack(track).length, track)
  distinct('lesson IDs', lessons.map(l => l.id))
  for (const l of lessons) {
    assert.ok(byTrack(l.track).includes(l), l.id)
    assert.equal(findLesson(l.id), l)
    assert.match(l.id, new RegExp(`^${l.track}-[0-9]+$`))
    const expected = Object.keys(skills).filter(s => s !== 'lab' || l.lab)
    assert.deepEqual(steps(l).sort(), expected.sort(), l.id)
    if (l.track !== 'alltag') assert.ok(l.lab?.code.trim(), `Missing lab for ${l.id}`)
  }
})

test('All Azure lesson references and the study guide point to Microsoft Learn', () => {
  for (const url of [studyGuide, ...byTrack('azure').map(l => l.source)]) {
    assert.ok(url)
    assert.equal(new URL(url).origin, 'https://learn.microsoft.com', url)
  }
})

test('Each quiz has distinct choices, one valid answer key and feedback', () => {
  for (const l of lessons) {
    nonempty(l.id, l.title, l.intro, l.reading, l.listening)
    for (const q of [l.read, l.listen, ...(l.lab ? [l.lab] : [])]) {
      nonempty(l.id, q.question, q.why)
      assert.equal(q.choices.length, 3, l.id)
      distinct(q.question, q.choices)
      assert.ok(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.choices.length, q.question)
    }
  }
})

test('Each grammar gap has answers and each production task has a rubric and model', () => {
  for (const l of lessons) {
    const g = l.grammar
    assert.deepEqual(g.sentence.match(/_+/g), ['___'], l.id)
    nonempty(l.id, g.hint, g.why)
    assert.ok(g.answers.length, l.id)
    distinct(l.id, g.answers)
    for (const p of [l.writing, l.speaking]) {
      nonempty(l.id, p.task, p.model)
      assert.equal(p.check.length, 3, p.task)
      distinct(p.task, p.check)
    }
  }
})

test('Vocabulary cards have distinct IDs and map back to their own lesson and position', () => {
  distinct('card IDs', deck.map(c => c.id))
  assert.equal(deck.length, lessons.reduce((n, l) => n + l.words.length, 0))
  for (const l of lessons) {
    assert.ok(l.words.length, l.id)
    distinct(l.id, l.words.map(w => w.de))
    const cards = deck.filter(c => c.lesson === l)
    l.words.forEach((word, i) => {
      nonempty(l.id, word.de, word.en, word.example)
      assert.deepEqual(cards[i], { ...word, lesson: l, index: i, id: `${l.id}-${i}` })
    })
  }
})
