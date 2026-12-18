import test from 'node:test'
import assert from 'node:assert/strict'
import { incidents, type Incident } from '../src/content/incidents'
import { blocker, draftFor, updateIncident, wordCount, type IncidentAction } from '../src/incidentLogic'
import { incidentIds, incidentLimits, validIncident, type IncidentDraft } from '../src/incidentTypes'
import { decode, initial, localDay, type State } from '../src/learning'

const now = new Date(2026, 11, 17, 23, 59)
const later = new Date(2026, 11, 18, 0, 1)
const finish: IncidentAction = {type: 'finish', marks: [true, true, true]}
const advance: IncidentAction = {type: 'advance'}
const restart: IncidentAction = {type: 'restart'}
const observation = 'Die Messwerte weichen deutlich ab.'
const hypothesis = 'Vielleicht ist der Dienst überlastet.'
const note = 'Der Dienst zeigt seit Mittag ungewöhnliche Werte. Bitte prüft zuerst die betroffenen Anfragen und vergleicht sie dann mit den bisherigen.'
const evidence = (task: Incident) => task.rows.flatMap((row, i) => row.relevant ? [i] : [])
const other = (index: number) => (index + 1) % 3
const step = (s: State, task: Incident, action: IncidentAction, time = now) => updateIncident(s, task, draftFor(s, task), action, time)
const seed = (task: Incident, patch: Partial<IncidentDraft> = {}): State => ({
  ...initial(),
  incidents: {[task.id]: {
    selected: evidence(task), initial: task.initial.correct, revised: task.revised.correct,
    stage: 4, observation, hypothesis, note, ...patch,
  }},
})

test('Wortgrenzen zählen deutsche Zusammensetzungen, aber keine Uhrzeiten oder Satzzeichen', () => {
  assert.equal(wordCount(' … 14:02, 250 / 4000, 7,5 %! 🧭'), 0)
  assert.equal(wordCount("Fu\u0308r E‑Mails gibt's Rückfragen – jetzt."), 5)
  assert.equal(wordCount('Die\nServer-Auslastung steigt\tseit gestern.'), 5)
  assert.equal(wordCount(note), 20)
})

test('Alle Fälle lassen sich Schritt für Schritt lösen, korrigieren und aus einer Sicherung fortsetzen', () => {
  assert.deepEqual(incidents.map(t => t.id), [...incidentIds])
  let state = initial()
  for (const [i, task] of incidents.entries()) {
    const draft = () => draftFor(state, task)
    const change = (action: IncidentAction) => {
      const next = step(state, task, action)
      assert.notEqual(next, state)
      assert.deepEqual(decode(JSON.stringify(next)), next)
      state = next
    }
    const blocked = () => {
      assert.ok(blocker(task, draft()))
      assert.equal(step(state, task, advance), state)
      assert.equal(step(state, task, finish), state)
    }
    const go = () => {
      const stage = draft().stage
      assert.equal(blocker(task, draft()), '')
      change(advance)
      assert.equal(draft().stage, stage + 1)
    }
    const rows = evidence(task)
    const extra = task.rows.findIndex(row => !row.relevant)
    assert.deepEqual(draft(), {stage: 0, selected: [], initial: -1, revised: -1, observation: '', hypothesis: '', note: ''})
    blocked()
    change({type: 'select', index: extra})
    const mixed = blocker(task, draft())
    blocked()
    for (const index of rows.slice().reverse()) change({type: 'select', index})
    assert.notEqual(blocker(task, draft()), mixed)
    blocked()
    change({type: 'select', index: extra})
    assert.deepEqual(draft().selected, rows)
    go()
    blocked()
    change({type: 'choose', index: other(task.initial.correct)})
    assert.equal(draft().initial, other(task.initial.correct))
    blocked()
    change({type: 'choose', index: task.initial.correct})
    go()
    change({type: 'write', field: 'observation', text: 'Vier Wörter sind zu … 123'})
    blocked()
    assert.match(blocker(task, draft()), /beobachtest/)
    change({type: 'write', field: 'observation', text: observation})
    change({type: 'write', field: 'hypothesis', text: 'Vielleicht ist der Dienst …'})
    blocked()
    assert.match(blocker(task, draft()), /Vermutung/)
    change({type: 'write', field: 'hypothesis', text: hypothesis})
    go()
    blocked()
    change({type: 'choose', index: other(task.revised.correct)})
    blocked()
    change({type: 'choose', index: task.revised.correct})
    go()
    change({type: 'write', field: 'note', text: note.split(' ').slice(0, 19).join(' ')})
    blocked()
    change({type: 'write', field: 'note', text: note})
    state = decode(JSON.stringify(state))
    assert.equal(blocker(task, draft()), '')
    assert.equal(step(state, task, advance), state)
    assert.equal(draft().day, undefined)
    assert.equal(state.days[localDay(now)] ?? 0, i)
    change(finish)
    assert.equal(draft().day, localDay(now))
    assert.equal(step(state, task, finish), state)
    assert.equal(state.days[localDay(now)], i + 1)
  }
  assert.equal(Object.keys(state.incidents!).length, incidents.length)
})

test('Ein Neustart bewahrt Texte und historischen Tag, aber keine Auswahl oder neue Gutschrift', () => {
  const task = incidents[0]
  const paid = step(seed(task), task, finish)
  const reset = step(paid, task, restart)
  assert.deepEqual(draftFor(reset, task), {
    stage: 0, selected: [], initial: -1, revised: -1, observation, hypothesis, note, day: localDay(now),
  })
  assert.equal(draftFor(paid, task).stage, 4)
  assert.equal(step(reset, task, finish, later), reset)
  let state = decode(JSON.stringify(reset))
  for (const index of evidence(task)) state = step(state, task, {type: 'select', index})
  state = step(state, task, advance)
  state = step(state, task, {type: 'choose', index: task.initial.correct})
  state = step(step(state, task, advance), task, advance)
  state = step(state, task, {type: 'choose', index: task.revised.correct})
  state = step(state, task, advance)
  assert.equal(draftFor(state, task).stage, 4)
  assert.equal(step(state, task, finish), state)
  const edited = step(state, task, {type: 'write', field: 'note', text: 'Neue Übergabe'})
  assert.equal(draftFor(edited, task).day, localDay(now))
  assert.equal(step(edited, task, finish, later), edited)
  const next = step(step(edited, task, {type: 'write', field: 'note', text: note}), task, finish, later)
  assert.deepEqual(next.days, {'2026-12-17': 1, '2026-12-18': 1})
  assert.equal(draftFor(next, task).day, localDay(later))
})

test('Unvollständige Selbsteinschätzungen und veraltete Bearbeitungen haben keine Wirkung', () => {
  const task = incidents[0]
  const s = initial()
  const first = draftFor(s, task)
  assert.equal(draftFor({...s, name: 'Sven'}, task), first)
  assert.notEqual(draftFor(s, incidents[1]), first)
  const started = step(s, task, {type: 'select', index: 0})
  assert.equal(updateIncident(started, task, first, restart), started)
  const ready = seed(task)
  const old = draftFor(ready, task)
  for (const marks of [[], [true, true], [true, false, true], [true, true, true, true], Array(3), [1, true, true]]) {
    assert.equal(step(ready, task, {type: 'finish', marks: marks as boolean[]}), ready)
  }
  assert.equal(step(ready, task, finish, new Date(NaN)), ready)
  const restored = decode(JSON.stringify(ready))
  assert.equal(updateIncident(restored, task, old, finish), restored)
  const edited = step(ready, task, {type: 'write', field: 'note', text: note + ' Danke!'})
  assert.equal(updateIncident(edited, task, old, restart), edited)
  assert.equal(updateIncident(edited, task, old, finish), edited)
  assert.equal(old.note, note)
})

test('Aktionen gelten nur in der richtigen Phase und innerhalb der Grenzen', () => {
  const task = incidents[1]
  const states = ([0, 1, 2, 3, 4] as const).map(stage => seed(task, {stage}))
  for (const [stage, state] of states.entries()) {
    if (stage !== 4) assert.equal(step(state, task, finish), state)
    if (stage !== 0) assert.equal(step(state, task, {type: 'select', index: 0}), state)
    if (stage !== 1 && stage !== 3) assert.equal(step(state, task, {type: 'choose', index: 0}), state)
    for (const field of ['observation', 'hypothesis', 'note'] as const) {
      const text = 'ä'.repeat(incidentLimits[field])
      assert.equal(step(state, task, {type: 'write', field, text: text + 'x'}), state)
      const next = step(state, task, {type: 'write', field, text})
      if (stage === (field === 'note' ? 4 : 2)) {
        assert.equal(draftFor(next, task)[field], text)
        assert.equal(step(next, task, {type: 'write', field, text}), next)
      } else assert.equal(next, state)
    }
  }
  for (const index of [-1, 0.1, NaN, task.rows.length]) assert.equal(step(states[0], task, {type: 'select', index}), states[0])
  for (const index of [-1, 0.1, NaN, 3]) assert.equal(step(states[1], task, {type: 'choose', index}), states[1])
})

test('Ein importierter Versuch beginnt bei der ersten offenen Frage und erhält den Text', () => {
  const task = incidents.find(t => t.rows.length < 8)!
  const day = localDay(now)
  const cases: [Partial<IncidentDraft>, number][] = [
    [{selected: [7]}, 0], [{selected: []}, 0],
    [{initial: other(task.initial.correct)}, 1],
    [{hypothesis: '123 und 456'}, 2],
    [{revised: other(task.revised.correct)}, 3],
  ]
  for (const [patch, stage] of cases) {
    const state = decode(JSON.stringify(seed(task, {day, ...patch})))
    const d = draftFor(state, task)
    assert.equal(d.stage, stage)
    assert.equal(draftFor(state, task), d)
    assert.equal(d.note, note)
    assert.equal(d.day, day)
    assert.ok(d.selected.every(index => index < task.rows.length))
    assert.equal(d.initial, stage === 0 ? -1 : patch.initial ?? task.initial.correct)
    assert.equal(d.revised, stage < 3 ? -1 : patch.revised)
    assert.ok(blocker(task, d))
    assert.equal(step(state, task, finish, later), state)
    assert.equal(step(state, task, advance), state)
    const reset = step(state, task, restart)
    assert.notEqual(reset, state)
    assert.equal(draftFor(reset, task).note, note)
    assert.equal(draftFor(reset, task).stage, 0)
    assert.equal(state.incidents![task.id]!.stage, 4)
  }
})

test('Ungültige Kennungen, fremde Felder und beschädigte Sicherungen werden abgelehnt', () => {
  const task = incidents[0]
  const good = draftFor(seed(task), task)
  assert.ok(validIncident(good, () => true))
  assert.ok(!validIncident({...good, selected: Array(2)}, () => true))
  assert.deepEqual(decode(JSON.stringify(initial())), initial())
  assert.throws(() => decode(JSON.stringify({...initial(), incidents: {falsch: good}})))
  for (const patch of [
    {stage: 5}, {stage: 1.5}, {stage: -1}, {selected: [1, 1]}, {selected: [-1]}, {selected: [8]},
    {selected: [1.5]}, {selected: ['1']}, {selected: {}}, {selected: null}, {initial: -2}, {revised: 3},
    {initial: '0'}, {revised: null}, {day: '2026-02-29'}, {day: ''}, {marks: [true, true, true]},
    {observation: null}, {hypothesis: undefined}, {note: 20}, {observation: 'x'.repeat(501)},
    {hypothesis: 'x'.repeat(501)}, {note: 'x'.repeat(1501)},
  ]) {
    assert.throws(() => decode(JSON.stringify({...initial(), incidents: {[task.id]: {...good, ...patch}}})))
  }
})
