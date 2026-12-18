import assert from 'node:assert/strict'
import test from 'node:test'
import { findLesson } from '../src/content'
import { incidents } from '../src/content/incidents'
import { incidentIds, incidentLimits } from '../src/incidentTypes'

const words = (value: string) => value.trim().split(/\s+/u).length
const relevant = (item: typeof incidents[number]) => item.rows.filter(row => row.relevant).map(row => row.cells)

test('three distinct incident workshops map to the right lessons and the saved IDs', () => {
  assert.deepEqual(incidents.map(item => item.id), [...incidentIds])
  assert.deepEqual(incidents.map(item => item.lesson), ['azure-15', 'azure-14', 'code-05'])
  assert.equal(new Set(incidents.map(item => item.title)).size, incidents.length)
  for (const item of incidents) {
    assert.ok(findLesson(item.lesson)?.lab, item.id)
    assert.equal(item.columns.length, 4)
    assert.equal(new Set(item.columns).size, 4)
    assert.ok(item.rows.length >= 6 && item.rows.length <= 8)
    assert.ok([2, 3].includes(relevant(item).length))
    assert.equal(new Set(item.rows.map(row => JSON.stringify(row.cells))).size, item.rows.length)
    for (const row of item.rows) {
      assert.equal(row.cells.length, item.columns.length)
      assert.ok(row.cells.every(cell => cell.trim() && cell.length <= 32))
      assert.equal(typeof row.relevant, 'boolean')
      assert.ok(words(row.why) >= 6, row.why)
    }
    assert.equal(item.terms.length, 3)
    assert.equal(new Set(item.terms).size, 3)
    for (const text of [item.title, item.intro, item.task, item.hint, ...item.columns, ...item.terms]) {
      assert.ok(text && text.trim() === text, item.id)
    }
  }
})

test('each case offers two distinct decisions, a speakable update and a short handover', () => {
  for (const stage of ['initial', 'revised'] as const) {
    const keys = incidents.map(item => item[stage].correct)
    assert.deepEqual(keys.sort(), [0, 1, 2])
  }
  for (const item of incidents) {
    assert.notEqual(item.initial.prompt, item.revised.prompt)
    for (const decision of [item.initial, item.revised]) {
      assert.ok(decision.prompt.endsWith('?'))
      assert.equal(decision.options.length, 3)
      assert.equal(new Set(decision.options).size, 3)
      assert.ok(decision.options.every(text => words(text) >= 8), item.id)
      assert.ok(words(decision.why) >= 12)
    }
    const sentences = item.update.match(/[.!?](?:\s|$)/gu) ?? []
    assert.ok(sentences.length >= 2 && sentences.length <= 4, item.id)
    assert.doesNotMatch(item.update, /[\d/;:_]|\p{Lu}{2,}/u)
    assert.ok(words(item.model) >= 25 && words(item.model) <= 70)
    assert.ok(item.model.length <= incidentLimits.note)
  }
})

test('the trace answer follows ParentId only inside the chosen operation, excluding siblings', () => {
  const [item] = incidents
  const rows = item.rows.map(row => row.cells)
  const operation = rows.filter(([id]) => id === 'T18')
  assert.equal(rows.filter(row => row[3].startsWith('Plätze laden')).length, 2)
  assert.equal(new Set(operation.map(row => row[1])).size, operation.length)
  const leaf = operation.find(row => row[3].startsWith('Plätze laden'))!
  const parent = operation.find(row => row[1] === leaf[2])!
  const root = operation.find(row => row[1] === parent[2])!
  assert.equal(root[2], '–')
  assert.deepEqual(relevant(item), [root, parent, leaf])
  const seconds = [root, parent, leaf].map(row => Number(row[3].split(' · ')[1].replace(' s', '').replace(',', '.')))
  assert.deepEqual(seconds, [7.2, 6.8, 6 + 0.4])
  assert.match(item.update, /vier Zehntelsekunden/)
  assert.match(item.update, /sechs Sekunden/)
  assert.match(item.initial.options[item.initial.correct], /Laden der Plätze/)
  assert.match(item.revised.options[item.revised.correct], /Verbindungen/)
})

test('checkout rates use each window’s denominator and the one-minute spike is contained in the second window', () => {
  const item = incidents[1]
  const checkout = item.rows.filter(row => row.cells[1] === 'Kasse').map(row => row.cells)
  assert.deepEqual(relevant(item), checkout)
  assert.deepEqual(checkout.map(row => row[0]), ['08:45', '09:00'])
  assert.deepEqual(checkout.map(([, , total, errors]) => 100 * Number(errors) / Number(total)), [3, 1.5])
  assert.equal(Number(checkout[1][3]), 12 + 15)
  assert.ok(Number(checkout[1][2]) > 100)
  assert.match(item.update, /hundert Anfragen.*zwölf/)
  assert.match(item.update, /vierzehn Minuten.*fünfzehn Fehler/)
  assert.match(item.initial.options[item.initial.correct], /halbiert/)
  assert.match(item.revised.options[item.revised.correct], /kurze Spitze/)
})

test('a later retry begins after the newer response and changes the display before its own response', () => {
  const item = incidents[2]
  const device = item.rows.filter(row => row.cells[1] === 'A').map(row => row.cells)
  assert.ok(device.length < item.rows.length)
  const events = device.filter(([, , search, event]) =>
    search === 'Kiel' ? event.startsWith('Antwort') : event.includes('Versuch 2'))
  assert.deepEqual(relevant(item), events)
  assert.deepEqual(events.map(([time, , search]) => [time, search]), [['4 s', 'Kiel'], ['5 s', 'Kie'], ['7 s', 'Kie']])
  assert.match(item.update, /fünf Sekunden.*Zwischenspeicher.*zwei Sekunden später/)
  assert.match(item.initial.options[item.initial.correct], /überschrieben/)
  assert.match(item.revised.options[item.revised.correct], /gespeicherten Treffer/)
})
