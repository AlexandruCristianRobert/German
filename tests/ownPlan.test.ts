import test from 'node:test'
import assert from 'node:assert/strict'
import { deck } from '../src/content'
import { suggest, type PlanItem } from '../src/dailyPlan'
import { decode, initial, localDay, nextReview, schedule, type State } from '../src/learning'
import { rateOwn, removeOwn, saveOwn } from '../src/ownLogic'
import type { OwnCard } from '../src/ownTypes'
import { planKey, validPlan, type Plan } from '../src/planState'

const now = new Date(2028, 1, 29, 11)
const time = now.getTime()
const day = localDay(now)
const yesterday = '2028-02-28'
const restore = (value: unknown) => decode(JSON.stringify(value))
const builtIn = deck.filter(c => c.lesson.track === 'code')
const own = (n: number, patch: Partial<OwnCard> = {}): OwnCard => ({
  id: n.toString(16).padStart(24, '0'), term: 'Ausdruck ' + n, meaning: 'Bedeutung ' + n,
  example: '', gap: '', track: 'code', day: yesterday, review: {level: 2, due: time - 1000 + n}, ...patch,
})
const item = (c: OwnCard): PlanItem => ({kind: 'own', id: c.id, reason: 'due'})
const vocab = (p: PlanItem) => p.kind === 'own' || p.kind === 'recall'
const card = own(1)
const key = planKey(item(card))
function planned(...cards: OwnCard[]): State {
  const plan: Plan = {day, focus: 'code', items: cards.map(item), marks: {}}
  return {...initial(), own: cards, plan}
}

test('Only eligible personal IDs enter a round, including the due instant and explicit exclusions', () => {
  const due = own(2, {review: {level: 0, due: time}})
  const future = own(3, {review: {level: 1, due: time + 1}})
  const other = own(4, {track: 'azure'})
  const state: State = {
    ...initial(), focus: 'code', own: [
      own(5, {day}), own(6, {review: undefined, day: undefined}), own(7, {review: undefined}),
      other, future, due, card,
    ],
  }
  const snapshot = structuredClone(state)
  const pick = (s: State, date = now, skip: string[] = []) => suggest(s, date, 12, skip).filter(i => i.kind === 'own')
  assert.deepEqual(pick(state), [item(card), item(due)])
  assert.deepEqual(pick(state, now, [key]), [item(due)])
  assert.deepEqual(pick(state, new Date(time + 1)), [item(card), item(due), item(future)])
  assert.deepEqual(pick({...state, focus: 'azure'}), [item(other)])
  assert.deepEqual(pick({...state, focus: 'alltag'}), [])
  assert.deepEqual(pick({...state, own: [own(8, {id: 'kein-karten-code'})]}), [])
  assert.deepEqual(state, snapshot)
})

test('Large backlogs share one vocabulary budget and alternate within it, preserving active practice', () => {
  const ownDeck = Array.from({length: 25}, (_, i) => own(25 - i))
  const state: State = {
    ...initial(), focus: 'code', own: ownDeck,
    reviews: Object.fromEntries(builtIn.map((c, i) => [c.id, {level: 1, due: time - 2000 + i}])),
  }
  const expected = ['recall:' + builtIn[0].id, key, 'recall:' + builtIn[1].id, planKey(item(own(2)))]
  for (let count = 1; count <= 12; count++) {
    const items = suggest(state, now, count)
    assert.equal(items.length, count)
    assert.equal(new Set(items.map(planKey)).size, count)
    assert.deepEqual(items.filter(vocab).map(planKey), expected.slice(0, Math.ceil(count / 3)))
    if (count > 1) assert.ok(items.some(i => i.kind === 'drill' && /\/(speaking|writing)$/.test(i.id)))
    if (count > 2) assert.ok(items.some(i => i.reason === 'new'))
  }
  const older = own(50, {review: {level: 1, due: time - 3000}})
  const oldest = suggest({...state, own: [older, ...ownDeck]}, now, 12).filter(vocab)
  assert.deepEqual(oldest.map(planKey), [planKey(item(older)), expected[0], key, expected[2]])
  const withOtherReviews = suggest({
    ...state, focus: 'mix', syntax: {[builtIn[0].lesson.id]: {level: 1, day: yesterday, due: time}},
    shadow: {[deck[0].lesson.id]: {level: 1, day: yesterday, due: time}},
  }, now, 8)
  for (const kind of ['syntax', 'shadow', 'own', 'recall']) assert.ok(withOtherReviews.some(i => i.kind === kind))
  assert.ok(withOtherReviews.filter(vocab).length <= 3)
})

test('A single vocabulary slot alternates after a completed round, but a skipped preview cannot steer it', () => {
  const prior: PlanItem = {kind: 'recall', id: builtIn[0].id, reason: 'due'}
  const plan: Plan = {day: yesterday, focus: 'code', items: [prior], marks: {}}
  const state: State = {
    ...initial(), plan, own: [card], focus: 'code',
    reviews: {[builtIn[1].id]: {level: 1, due: time - 2000}},
  }
  assert.equal(suggest(state, now, 3)[0].kind, 'recall')
  plan.marks[planKey(prior)] = 'practice'
  assert.deepEqual(suggest(state, now, 3)[0], item(card))
  assert.equal(suggest({...state, own: []}, now, 3)[0].kind, 'recall')
})

test('A plan stores only opaque references, and imports reject lost IDs, leaked fields or invalid marks', () => {
  const state = planned(card)
  const plan = state.plan!
  const entry = item(card)
  assert.ok(validPlan(plan, state.own))
  assert.equal(validPlan(plan), false)
  assert.deepEqual(restore(state), state)
  for (const cards of [undefined, [], [own(2)], [card, card], null, {id: card.id}]) {
    assert.throws(() => restore({...state, own: cards}), /Ungültige Sicherung/)
  }
  for (const invalid of [
    {...entry, id: own(2).id}, {...entry, id: builtIn[0].id}, {...entry, id: 'A'.repeat(24)},
    {...entry, id: 'a'.repeat(23)}, {...entry, id: [card.id]}, {...entry, id: '__proto__'},
    {...entry, reason: 'new'}, {...entry, term: card.term}, {...entry, track: 'code'},
  ]) {
    const broken = {...plan, items: [invalid]}
    assert.equal(validPlan(broken, state.own), false)
    assert.throws(() => restore({...state, plan: broken}), /Ungültige Sicherung/)
  }
  for (const broken of [
    {...plan, items: [entry, entry]}, {...plan, marks: {[key]: 'complete'}},
    {...plan, marks: {[planKey(item(own(2)))]: 'ok'}},
  ]) assert.throws(() => restore({...state, plan: broken}), /Ungültige Sicherung/)
})

test('An honest first attempt determines the plan mark, while the rating independently sets the interval', () => {
  const state = planned(card)
  for (const rating of ['good', 'easy', 'again'] as const) {
    for (const firstTry of [true, false, undefined]) {
      const result = rateOwn(state, structuredClone(card), rating, now, firstTry)
      const mark = firstTry !== false && rating !== 'again' ? 'ok' : 'practice'
      assert.deepEqual(result.plan?.marks, {[key]: mark})
      assert.deepEqual(result.own![0].review, nextReview(card.review, rating, time))
      assert.deepEqual(result.days, {[day]: 1})
      assert.deepEqual(restore(result), result)
      assert.equal(rateOwn(result, card, 'good', now, true), result)
    }
  }
  assert.deepEqual(state.plan?.marks, {})
  const passed = rateOwn(state, card, 'easy', now, true)
  const changed = rateOwn(passed, passed.own![0], 'again', now, false)
  assert.deepEqual(changed.plan?.marks, {[key]: 'ok'})
  assert.deepEqual(changed.days, {[day]: 1})
  assert.equal(changed.own![0].review?.level, 0)
})

test('Early retries never delay a ten-minute lapse or prematurely promote a planned card', () => {
  const state = rateOwn(planned(card), card, 'again', now, true)
  const retry = state.own![0]
  const deadline = time + 600_000
  assert.deepEqual(retry.review, {level: 0, due: deadline})
  assert.equal(state.plan?.marks[key], 'practice')
  for (const rating of ['again', 'good', 'easy'] as const) {
    assert.equal(nextReview(retry.review, rating, deadline - 1), retry.review)
    assert.equal(rateOwn(state, retry, rating, new Date(deadline - 1), true), state)
  }
  const done = rateOwn(state, retry, 'good', new Date(deadline), true)
  assert.equal(done.plan?.marks[key], 'ok')
  assert.equal(done.own![0].review?.level, 1)
  assert.deepEqual(done.days, {[day]: 1})
  assert.ok(!suggest(state, new Date(deadline), 12).some(i => i.kind === 'own'))
  const built = schedule(initial(), builtIn[0].id, 'again', time)
  assert.equal(schedule(built, builtIn[0].id, 'again', deadline - 1), built)
  assert.equal(schedule(built, builtIn[0].id, 'again', deadline).reviews[builtIn[0].id].due, deadline + 600_000)
})

test('A local midnight does not transfer plan marks or cancel an early review interval', () => {
  const before = new Date(2028, 1, 29, 23, 59)
  const after = new Date(2028, 2, 1, 0, 1)
  const state = rateOwn(planned(card), card, 'again', before)
  const current = state.own![0]
  assert.ok(!suggest(state, after, 12).some(i => i.kind === 'own'))
  assert.ok(suggest(state, new Date(current.review!.due), 12).some(i => i.kind === 'own'))
  const early = rateOwn(state, current, 'easy', after, true)
  assert.deepEqual(early.own![0].review, current.review)
  assert.deepEqual(early.days, {[day]: 1, [localDay(after)]: 1})
  assert.equal(early.plan, state.plan)
  const later = rateOwn(early, early.own![0], 'good', new Date(current.review!.due), true)
  assert.equal(later.plan?.marks[key], 'practice')
  assert.deepEqual(later.days, early.days)
})

test('Edits preserve references, and frozen prompts cannot rate or remove a changed card from another tab', () => {
  const state = planned(card)
  const edited = saveOwn(state, {...card, term: 'geändert', track: 'azure'}, card.id, card)
  assert.equal(edited.own![0].review, undefined)
  assert.equal(edited.plan, state.plan)
  assert.deepEqual(restore(edited), edited)
  assert.equal(removeOwn(edited, card), edited)
  assert.equal(rateOwn(edited, card, 'easy', now, true), edited)
  const result = rateOwn(edited, edited.own![0], 'good', now, true)
  assert.equal(result.plan?.marks[key], 'ok')
  const revised = saveOwn(result, {...result.own![0], meaning: 'neuer Sinn'}, card.id, result.own![0])
  assert.deepEqual(revised.plan?.marks, {})
  assert.equal(revised.plan?.items.length, 1)
  assert.deepEqual(restore(revised), revised)
  assert.deepEqual(rateOwn(revised, revised.own![0], 'easy', now).days, {[day]: 1})
})

test('A positive self-rating after a hint keeps a retry available without overriding the chosen interval', () => {
  const state = planned(card)
  const helped = rateOwn(state, card, 'easy', now, false)
  const rated = helped.own![0]
  assert.equal(rated.review?.level, 4)
  assert.equal(rated.retryAfter, time + 600_000)
  assert.equal(restore(helped).plan?.marks[key], 'practice')
  const early = rateOwn(helped, rated, 'good', new Date(time + 599_999), true)
  assert.equal(early, helped)
  const solved = rateOwn(early, rated, 'good', new Date(time + 600_000), true)
  assert.equal(solved.own![0].retryAfter, undefined)
  assert.equal(solved.plan?.marks[key], 'ok')
  assert.deepEqual(solved.own![0].review, rated.review)
  assert.deepEqual(solved.days, {[day]: 1})
  const edited = saveOwn(helped, {...rated, term: 'Neues Wort'}, rated.id, rated)
  assert.equal(edited.own![0].retryAfter, undefined)
  assert.equal(edited.plan?.marks[key], undefined)
  for (const retryAfter of [-1, 0.1, 'falsch', {}]) {
    assert.throws(() => restore({...state, own: [{...rated, retryAfter}]}))
  }
})

test('Deletion prunes exactly one item and its mark, including the final item of an expired round', () => {
  const other = own(2)
  const extra = own(3)
  const drill: PlanItem = {kind: 'drill', id: builtIn[0].lesson.id + '/reading', reason: 'continue'}
  const state = planned(card, other)
  state.plan!.items.push(drill)
  state.plan!.marks[planKey(drill)] = 'practice'
  state.own!.push(extra)
  assert.equal(removeOwn(state, extra).plan, state.plan)
  const rated = rateOwn(state, card, 'good', now)
  const snapshot = structuredClone(rated)
  const remaining = removeOwn(rated, rated.own![0])
  assert.deepEqual(remaining.plan, {day, focus: 'code', items: [item(other), drill], marks: {[planKey(drill)]: 'practice'}})
  assert.deepEqual(remaining.days, {[day]: 1})
  assert.deepEqual(restore(remaining), remaining)
  assert.deepEqual(rated, snapshot)
  assert.equal(rateOwn(remaining, rated.own![0], 'easy', now), remaining)
  const only = planned(card)
  only.plan!.day = yesterday
  only.plan!.marks[key] = 'ok'
  const removed = removeOwn(only, card)
  assert.equal(removed.plan, undefined)
  assert.deepEqual(restore(removed), removed)
  assert.equal(removeOwn(planned(card), card).plan, undefined)
})

test('Flashcard self-assessment dates survive backup without suppressing a due typed recall', () => {
  const id = builtIn[0].id
  const state = {...initial(), reviews: {[id]: {level: 0, due: time}}, flashDays: {[id]: day}}
  assert.deepEqual(restore(state), state)
  assert.deepEqual(suggest(state, now, 3)[0], {kind: 'recall', id, reason: 'due'})
  assert.deepEqual(restore(initial()), initial())
  for (const flashDays of [
    null, [], false, {[card.id]: day}, {['__proto__']: day}, {[id]: 42}, {[id]: '2027-02-29'}, {[id]: day + 'T09:00:00Z'},
  ]) assert.throws(() => restore({...state, flashDays}), /Ungültige Sicherung/)
})
