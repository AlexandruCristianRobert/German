import assert from 'node:assert/strict'
import test from 'node:test'
import { cleanDraft, draftProblem, gapParts, queueOwn, rateOwn, removeOwn, sameOwn, saveOwn, validOwn } from '../src/ownLogic'
import { blankDraft, ownLimits, type OwnCard, type OwnDraft } from '../src/ownTypes'
import { decode, initial, localDay, nextReview, type Rating, type State } from '../src/learning'
import { lessons } from '../src/content'
import { radioIds } from '../src/radioTypes'
import { articleIds } from '../src/readerTypes'

const id = (n: number) => n.toString(16).padStart(24, '0')
const now = new Date(2028, 1, 29, 23, 55)
const day = localDay(now)
const tenMinutes = new Date(now.getTime() + 600_000)
const draft: OwnDraft = {
  term: 'die Prüfung', meaning: 'the check', example: 'Die Prüfung läuft gerade.', gap: 'Prüfung', track: 'code',
}
const card: OwnCard = { ...draft, id: id(1) }
const rated: OwnCard = { ...card, day, review: { level: 2, due: now.getTime() } }
const state = (...cards: OwnCard[]): State => ({ ...initial(), own: cards })
const encoded = (own: unknown) => JSON.stringify({ ...initial(), own })

test('cleanDraft keeps only editable fields, preserving case, NFC and a single-line example', () => {
  const raw = {
    ...rated, term: '  die Pru\u0308fung ', meaning: ' the check\n',
    example: 'Die Pru\u0308fung\r\nläuft\u2028gerade. ', gap: ' Pru\u0308fung ', origin: ' radio/markt ', extra: 'private',
  }
  const clean = cleanDraft(raw)
  assert.deepEqual(clean, { ...draft, origin: 'radio/markt' })
  assert.deepEqual(cleanDraft(clean), clean)
  assert.equal(draftProblem(raw, []), '')
  assert.deepEqual(saveOwn(initial(), raw, card.id).own, [{ ...clean, id: card.id }])
  assert.deepEqual(cleanDraft(rated), draft)
  assert.equal(raw.term, '  die Pru\u0308fung ')
})

test('term and meaning are required, examples and gaps are optional and literal', () => {
  const basic = { ...blankDraft(), term: 'C', meaning: 'Programmiersprache' }
  assert.equal(draftProblem(basic, []), '')
  assert.equal(draftProblem({ ...basic, example: 'Sie schreibt das Modul in C.' }, []), '')
  assert.equal(draftProblem({ ...basic, example: 'C', gap: 'C' }, []), '')
  for (const bad of [
    { term: '   ' }, { term: '\u200b' }, { meaning: '\t\n' }, { example: '' }, { gap: 'prüfung' },
    { track: 'mix' }, { track: 'constructor' }, { term: 'Prü\0fung' }, { example: '\ud800' },
    { meaning: null }, { gap: 42 }, { origin: 'https://example.org' },
  ]) {
    const d = { ...draft, ...bad } as OwnDraft
    const s = initial()
    assert.ok(draftProblem(d, []))
    assert.equal(saveOwn(s, d, card.id), s)
  }
})

test('one shared answer replaces every exact occurrence, without regex interpretation or loss of empty parts', () => {
  const parts = (example: string, gap: string) => gapParts({ ...draft, example, gap })
  assert.deepEqual(parts('C++ und C++', 'C++'), ['', ' und ', ''])
  assert.deepEqual(parts('CC oder c', 'C'), ['', '', ' oder c'])
  assert.deepEqual(parts('Wie läuft es? Wie läuft es?', 'Wie läuft'), ['', ' es? ', ' es?'])
  assert.deepEqual(parts('Die Prüfung', 'prüfung'), [])
  assert.deepEqual(parts('Die Prüfung', 'Pru\u0308fung'), [])
  assert.deepEqual(parts('Die Prüfung', ' '), [])
  assert.deepEqual(parts('Die\u200b Prüfung', '\u200b'), [])
  assert.deepEqual(parts('Die Prüfung', ''), [])
  assert.deepEqual(parts('', 'Prüfung'), [])
  assert.deepEqual(parts('x'.repeat(ownLimits.gap + 1), 'x'.repeat(ownLimits.gap + 1)), [])
})

test('only exact internal reading, listening, radio and article routes are accepted as sources', () => {
  for (const origin of [
    ...lessons.flatMap(l => ['lesson/' + l.id, 'hoeren/' + l.id]),
    ...articleIds.map(k => 'lesen/' + k), ...radioIds.map(k => 'radio/' + k),
  ]) {
    const c = { ...card, origin }
    assert.equal(draftProblem(c, []), '', origin)
    assert.equal(validOwn([c]), true, origin)
  }
  for (const origin of ['', 'lesson', 'lesson/', '#lesson/' + lessons[0].id, 'lesen/unknown', 'radio/constructor',
    'https://example.org', '//example.org', 'radio/markt#foo', 'radio/markt?text=hi', 'radio/../markt',
    'hoeren/' + lessons[0].id + '/listening', 'lesson/' + lessons[0].id + '/reading']) {
    assert.equal(validOwn([{ ...card, origin }]), false)
    assert.ok(draftProblem({ ...draft, origin }, []))
  }
})

test('the normalized term and meaning identify duplicates independently of track, source or example', () => {
  const duplicate: OwnDraft = {
    ...draft, term: ' Die   PRU\u0308FUNG ', meaning: 'THE  Check', track: 'azure', example: '', gap: '',
  }
  const s = state(card)
  assert.ok(draftProblem(duplicate, [card]))
  assert.equal(draftProblem(duplicate, [card], card.id), '')
  assert.equal(saveOwn(s, duplicate, id(2)), s)
  const second = saveOwn(s, { ...duplicate, meaning: 'the exam' }, id(2))
  assert.deepEqual(second.own?.map(c => c.id), [id(2), id(1)])
  assert.equal(validOwn(second.own), true)
  assert.equal(saveOwn(second, draft, id(2), second.own![0]), second)
  assert.equal(validOwn([card, { ...cleanDraft(duplicate), id: id(2) }]), false)
})

test('all field limits are inclusive, and the complete library permits edits but no more additions', () => {
  const full = {
    ...card, term: 'a'.repeat(ownLimits.term), meaning: 'b'.repeat(ownLimits.meaning),
    example: 'c'.repeat(ownLimits.example), gap: 'c'.repeat(ownLimits.gap),
  }
  assert.equal(validOwn([full]), true)
  assert.equal(draftProblem(full, []), '')
  for (const key of ['term', 'meaning', 'example', 'gap'] as const) {
    const large = { ...full, [key]: full[key] + 'c' }
    assert.ok(draftProblem(large, []).includes(String(ownLimits[key])))
    assert.equal(validOwn([large]), false)
  }
  const cards = Array.from({ length: ownLimits.cards }, (_, i) => ({ ...card, id: id(i), term: 'Karte ' + i }))
  const s = state(...cards)
  assert.ok(validOwn(cards))
  const extra = { ...card, id: id(ownLimits.cards) }
  assert.equal(validOwn([...cards, extra]), false)
  assert.equal(saveOwn(s, draft, extra.id), s)
  assert.ok(draftProblem(draft, cards).includes(String(ownLimits.cards)))
  assert.equal(draftProblem(draft, cards, cards[1].id), '')
  const edited = saveOwn(s, draft, cards[1].id, cards[1])
  assert.deepEqual(edited.own?.map(c => c.id), cards.map(c => c.id))
  assert.equal(edited.own?.[1].term, draft.term)
  assert.equal(cards[1].term, 'Karte 1')
})

test('full-content comparison survives JSON reloads and detects every changed editable or review field', () => {
  const c = { ...rated, origin: 'radio/markt' }
  assert.equal(sameOwn(undefined, c), false)
  assert.ok(sameOwn(JSON.parse(JSON.stringify(c)), c))
  for (const change of [
    { id: id(2) }, { term: 'neu' }, { meaning: 'neu' }, { gap: '' }, { example: 'neu' }, { track: 'azure' },
    { origin: 'radio/nachtbus' }, { origin: undefined }, { day: '2028-03-01' }, { review: undefined },
    { review: { level: 1, due: c.review!.due } }, { review: { level: 2, due: c.review!.due + 1 } },
  ] as Partial<OwnCard>[]) assert.equal(sameOwn({ ...c, ...change }, c), false)
})

test('stale edits, ratings and removals cannot overwrite another tab or recreate a deleted card', () => {
  const s = state(card)
  const copy = structuredClone(card)
  const changed = saveOwn(s, { ...draft, meaning: 'die Kontrolle' }, card.id, copy)
  assert.notEqual(changed, s)
  assert.equal(saveOwn(changed, draft, card.id), changed)
  assert.equal(saveOwn(changed, draft, card.id, copy), changed)
  assert.equal(saveOwn(changed, draft, id(2), copy), changed)
  assert.equal(rateOwn(changed, copy, 'good', now), changed)
  assert.equal(removeOwn(changed, copy), changed)
  const ratedState = rateOwn(s, copy, 'good', now)
  assert.equal(saveOwn(ratedState, draft, card.id, copy), ratedState)
  assert.equal(removeOwn(ratedState, copy), ratedState)
  const removed = removeOwn(ratedState, structuredClone(ratedState.own![0]))
  assert.deepEqual(removed.own, [])
  assert.equal(removed.days[day], 1)
  assert.equal(saveOwn(removed, draft, card.id, copy), removed)
  assert.equal(rateOwn(removed, copy, 'again', now), removed)
  assert.equal(removeOwn(removed, copy), removed)
})

test('edits to term, sense or gap remove the schedule only, preserving same-day credit', () => {
  const s = rateOwn(state(card), card, 'good', now)
  const current = s.own![0]
  for (const patch of [{ term: 'Prüfung' }, { meaning: 'exam' }, { gap: 'läuft' }, { gap: '' }]) {
    const edited = saveOwn(s, { ...current, ...patch }, current.id, current)
    const saved = edited.own![0]
    assert.equal(saved.review, undefined)
    assert.equal(saved.day, day)
    assert.ok(validOwn(edited.own))
    assert.deepEqual(queueOwn(edited.own!, now.getTime()), [saved])
    const practiced = rateOwn(edited, saved, 'easy', now)
    assert.equal(practiced.days[day], 1)
    assert.equal(practiced.own![0].review?.level, 2)
  }
  const edited = saveOwn(s, { ...current, example: 'Die Prüfung ist beendet.', track: 'alltag', origin: 'radio/markt' },
    current.id, current)
  assert.deepEqual(edited.own![0].review, current.review)
  assert.equal(saveOwn(s, { ...current, term: ' die Pru\u0308fung ' }, current.id, current), s)
})

test('the existing review intervals apply, with one credit per card per local day across midnight', () => {
  const other = { ...card, id: id(2), meaning: 'the exam' }
  const s = state(card, other)
  const retry = rateOwn(s, card, 'again', now)
  assert.deepEqual(retry.own![0].review, nextReview(undefined, 'again', now.getTime()))
  assert.equal(retry.days[day], 1)
  assert.equal(rateOwn(retry, retry.own![0], 'easy', now), retry)
  const two = rateOwn(retry, other, 'good', now)
  assert.equal(two.days[day], 2)
  const earlier = rateOwn(two, two.own![1], 'again', now)
  assert.equal(earlier.own![1].review?.due, tenMinutes.getTime())
  assert.equal(earlier.days[day], 2)
  const next = rateOwn(earlier, earlier.own![0], 'good', tenMinutes)
  assert.equal(next.own![0].review?.level, 1)
  assert.equal(next.days[localDay(tenMinutes)], 1)
  assert.equal(next.days[day], 2)
  assert.deepEqual(s.days, {})
  assert.equal(card.review, undefined)
  assert.equal(rateOwn(s, card, 'bad' as Rating, now), s)
  assert.equal(rateOwn(s, card, 'good', new Date(NaN)), s)
})

test('early success on a new day counts once without pushing the original review further away', () => {
  const first = rateOwn(state(card), card, 'easy', now)
  const early = rateOwn(first, first.own![0], 'good', tenMinutes)
  assert.equal(early.days[localDay(tenMinutes)], 1)
  assert.deepEqual(early.own![0].review, first.own![0].review)
  assert.equal(rateOwn(early, early.own![0], 'easy', tenMinutes), early)
})

test('due items come first in stable deadline order, then new cards in their existing order', () => {
  const time = now.getTime()
  const build = (n: number, due?: number): OwnCard => ({
    ...card, id: id(n), term: 'Wort ' + n, ...(due === undefined ? {} : { day, review: { level: 1, due } }),
  })
  const list = [build(1), build(2, time), build(3, time - 1), build(4, time + 1), build(5), build(6, time - 1)]
  const original = structuredClone(list)
  assert.deepEqual(queueOwn(list, time).map(c => c.id), [3, 6, 2, 1, 5].map(id))
  assert.deepEqual(list, original)
  assert.deepEqual(queueOwn([], time), [])
})

test('the normal backup reader accepts optional personal libraries, preserving metadata and edited cards', () => {
  assert.equal(decode(encoded(undefined)).own, undefined)
  assert.deepEqual(decode(encoded([])).own, [])
  const data = [{ ...rated, origin: 'radio/markt' }, { ...card, day, id: id(2), meaning: 'the exam' }]
  assert.deepEqual(decode(encoded(data)).own, data)
  assert.equal(validOwn([Object.assign(Object.create(null), rated)]), true)
  assert.equal(validOwn([Object.create(rated)]), false)
  assert.equal(validOwn(Array(2)), false)
})

test('malformed personal cards and unknown nested fields are rejected on import', () => {
  const badFields = [
    { id: 'a'.repeat(23) }, { id: 'a'.repeat(25) }, { id: 'A'.repeat(24) }, { id: 'x'.repeat(24) },
    { term: '' }, { term: '  die Prüfung' }, { meaning: null }, { term: 'die Pru\u0308fung' },
    { term: 'die\nPrüfung' }, { gap: 'prüfung' }, { example: undefined }, { track: 'mix' },
    { origin: 'https://example.org/lesson' }, { url: 'https://example.org' }, { hidden: true },
    { day: '2027-02-29' }, { day: '2028-02-30' }, { day: '2028-2-29' }, { day: undefined },
    { review: null }, { review: [] }, { review: { level: 0 } }, { review: { due: 0, level: 1, note: 'x' } },
    ...[-1, 8, 1.5, '2'].map(level => ({ review: { level, due: 100 } })),
    ...[-1, 1.5, '0', 8_640_000_000_000_000].map(due => ({ review: { level: 0, due } })),
  ]
  for (const invalid of [
    null, {}, 'cards', [null], [[]], [rated, { ...card, meaning: 'another' }],
    [card, { ...card, id: id(2), meaning: 'THE CHECK' }], ...badFields.map(patch => [{ ...rated, ...patch }]),
  ]) {
    assert.equal(validOwn(invalid), false, JSON.stringify(invalid))
    assert.throws(() => decode(encoded(invalid)), /Ungültige Sicherung/)
  }
  for (const bad of ['x', 'A'.repeat(24), 'x'.repeat(24)]) {
    const s = initial()
    assert.equal(saveOwn(s, draft, bad), s)
  }
})
