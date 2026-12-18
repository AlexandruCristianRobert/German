import assert from 'node:assert/strict'
import test from 'node:test'
import { decode, initial, type State } from '../src/learning'
import { portableProfile } from '../src/portable'

const day = '2028-02-29'
const ownId = 'a'.repeat(24)
const card = 'code-01-0'
const due = 1_850_000_000_000
const sentence = {level: 0, due, day}

// Require every recognized top-level field here so a new feature also gets
// a preservation check, including optional, zero-valued and unfinished data.
function complete(): Required<State> {
  return {
    ...initial(),
    name: 'Jörg', focus: 'azure', goal: 8, last: 'azure-02',
    days: {[day]: 4}, done: {'azure-02/reading': true}, missed: {'azure-02/reading': false},
    drafts: {'code-01': 'Neue Fassung.\nÄnderungen an der Kasse.'},
    writingOriginals: {'code-01': 'Erste Fassung.'},
    course: {chapter: 'code-2', mode: 'mix', index: 3},
    courseSentences: {'code-2': 'Wenn wir das vorher gewusst hätten …'},
    pinnedTasks: ['js:porto', 'lesen:hof', 'dialog:code-01'],
    own: [{
      term: 'ausfallen', meaning: 'to be cancelled', example: 'Der Zug fällt aus.', gap: 'fällt aus',
      track: 'alltag', origin: 'radio/markt', id: ownId, day, review: {level: 1, due}, retryAfter: due - 10,
    }],
    plan: {
      day, focus: 'mix',
      items: [
        {kind: 'drill', id: 'azure-02/reading', reason: 'continue'},
        {kind: 'recall', id: card, reason: 'due'},
        {kind: 'syntax', id: 'code-01', reason: 'due'},
        {kind: 'shadow', id: 'azure-01', reason: 'due'},
        {kind: 'grammatik', id: 'alltag-relativ-1', reason: 'due'},
        {kind: 'own', id: ownId, reason: 'due'},
      ],
      marks: {'drill:azure-02/reading': 'ok', ['own:' + ownId]: 'practice'},
    },
    check: {answers: [0, 1, 2, 0, 2, 1, 1, 1, 0], day, withText:[9], practice:{1:{day,mark:'supported'}}},
    checkDraft:[2,0], checkDraftText:[3],
    reviews: {[card]: {level: 0, due}, 'azure-01-1': {level: 7, due: 0}},
    flashDays: {[card]: day}, recall: {[card]: {day, independent: false}}, bookmarks: {[card]: false},
    syntax: {'code-01': sentence}, shadow: {'azure-01': sentence},
    grammatik: {'alltag-relativ-1': {...sentence, score: 0}},
    dialogs: {'code-01/1': {day, confident: 1}},
    talks: {platz: {notes: ['Bäume', '', 'Kosten', 'Vorschlag'],
      last: {day, seconds: 110, question: 0, reply: 25, marks: [true, false, true, true]}}},
    radio: {markt: {choices: [0, 0, 2], withText: true, checked: true, notes: 'Samstag', reply: 'Für mich wäre …', day, best: 3, unaided: 0}},
    reader: {hof: {responses: [{choice: 1, paragraph: 2}], pinned: [4, 1], draft: 'Im Hof …', best: 4, readDay: day, writingDay: day}},
    sql: {'ticket-filter': {query: 'SELECT 1', day}, 'versand-preis': {query: ''}},
    yaml: {'path-filter': {source: 'trigger: none\n', comment: 'Pfad prüfen.', day}},
    incidents:{buchung:{selected:[1,3],initial:-1,observation:'Ein Kunde wartet.',hypothesis:'',revised:-1,note:'',stage:0}},
    javascript: {porto: {source: 'function porto(p) { return p }', gap: 'würde', note: 'Testen wir noch einmal.', day}},
    git: {versand: {commands: ['git status', 'git add app.ts'], day, gap: '', note: 'Die Datei fehlt.'}},
  }
}

test('a legacy v1 profile remains a plain unwrapped file without optional sections', () => {
  const legacy: State = {
    version: 1, goal: 3, name: 'Bärbel', focus: 'mix', last: 'alltag-01',
    days: {[day]: 1}, done: {}, missed: {}, drafts: {'alltag-01': 'Schöne Grüße'},
    reviews: {[card]: {level: 2, due}}, bookmarks: {[card]: true},
  }
  assert.deepEqual(decode(JSON.stringify(legacy)), legacy)
  assert.deepEqual(JSON.parse(portableProfile(legacy)), legacy)
  assert.deepEqual(decode(portableProfile(initial())), initial())
})

test('all supported progress, private study text and review dates survive an export and restore', () => {
  const state = complete()
  const text = portableProfile(state)
  assert.deepEqual(JSON.parse(text), state)
  assert.deepEqual(decode(text), state)
  assert.equal(portableProfile(decode(text)), text)
})

test('additional v1 fields never reach restored state, normal storage or an exported file', () => {
  const state = complete()
  const secret = 'NUR IM GESPRÄCH'
  const extra = {
    audio: secret, messages: [{text: secret}], ['__proto__']: {nested: secret},
    constructor: secret, toJSON: secret, hasOwnProperty: secret,
  }
  const dirty = {
    ...state, ...extra, tutor: {transcript: secret},
    check: {...state.check, ...extra},
    plan: {...state.plan, ...extra, items: state.plan.items.map(item => item.kind === 'own' ? item : {...item, ...extra})},
    sql: {...state.sql, 'ticket-filter': {...state.sql['ticket-filter'], ...extra}},
    syntax: {'code-01': {...sentence, ...extra}},
    shadow: {'azure-01': {...sentence, ...extra}},
    reviews: {...state.reviews, [card]: {...state.reviews[card], ...extra}},
    recall: {[card]: {...state.recall[card], ...extra}},
  }
  const input = JSON.stringify(dirty)
  assert.ok(input.includes(secret))
  const restored = decode(input)
  assert.deepEqual(restored, state)
  assert.ok(!JSON.stringify(restored).includes(secret))
  const text = portableProfile(dirty)
  assert.ok(!text.includes(secret))
  assert.deepEqual(JSON.parse(text), state)
  assert.equal(JSON.stringify(dirty), input)
})

test('strict records still reject unexpected private data and invalid references at any depth', () => {
  const s = complete()
  for (const patch of [
    {own: [{...s.own[0], review: {...s.own[0].review, transcript: 'text'}}]},
    {plan: {...s.plan, items: [...s.plan.items.slice(0, -1), {...s.plan.items.at(-1), term: 'Kopie'}]}},
    {plan: {...s.plan, marks: {'own:unknown': 'ok'}}},
    {talks: {platz: {...s.talks.platz, last: {...s.talks.platz.last, audio: 'blob'}}}},
    {reader: {hof: {...s.reader.hof, responses: [{choice: 1, paragraph: 2, transcript: 'text'}]}}},
    {dialogs: {'code-01/1': {day, confident: 1, reply: 'text'}}},
    {reviews: {constructor: {level: 2, due}}},
    {sql: {['__proto__']: {query: 'x'}}},
  ]) {
    const invalid = {...s, ...patch} as State
    assert.throws(() => decode(JSON.stringify(invalid)), /Ungültige Sicherung/)
    assert.throws(() => portableProfile(invalid), /Ungültige Sicherung/)
  }
})

test('extra fields cannot conceal malformed recognized data', () => {
  const s = complete()
  for (const patch of [
    {version: 2}, {goal: 0}, {name: null}, {last: ['code-01']},
    {plan: {...s.plan, items: [{kind: 'drill', reason: 'new', id: 'alltag-01/lab'}]}},
    {check: {...s.check, answers: [1, 2, 0, 1, 0, 2, 1, 1, false]}},
    {syntax: {'code-01': {...sentence, day: '2027-02-29'}}},
    {shadow: {'azure-01': {...sentence, due: -1}}},
    {reviews: {[card]: {level: 2.5, due}}},
    {recall: {[card]: {day, independent: 0}}},
    {sql: {'ticket-filter': {query: ['SELECT 1']}}},
  ]) {
    const invalid = {...s, ...patch, extra: true} as unknown as State
    assert.throws(() => decode(JSON.stringify(invalid)), /Ungültige Sicherung/)
    assert.throws(() => portableProfile(invalid), /Ungültige Sicherung/)
  }
})

test('normalizing editor line endings for export leaves the source state untouched', () => {
  const s = complete()
  s.javascript.porto!.source = 'eins\r\nzwei\r'
  s.yaml['path-filter'].source = 'eins\r\nzwei\r'
  const restored = decode(portableProfile(s))
  assert.equal(restored.javascript?.porto?.source, 'eins\nzwei\n')
  assert.equal(restored.yaml?.['path-filter'].source, 'eins\nzwei\n')
  assert.equal(s.javascript.porto!.source, 'eins\r\nzwei\r')
  assert.equal(s.yaml['path-filter'].source, 'eins\r\nzwei\r')
})
