import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decode, initial, type State } from '../src/learning'
import { ownLimits, type OwnCard } from '../src/ownTypes'
import { supplement } from '../src/transfer'

const day = '2026-03-21'
const local = '2026-03-19'
const saved = (values: Partial<State>) => decode(JSON.stringify({ ...initial(), ...values }))
const card = (i: number, patch: Partial<OwnCard> = {}): OwnCard => ({
  id: i.toString(16).padStart(24, '0'), term: 'Beispiel ' + i, meaning: 'example',
  example: '', gap: '', track: 'code', ...patch,
})

function transfer(here: Partial<State>, file: Partial<State>) {
  const current = saved(here)
  const incoming = saved(file)
  const result = supplement(current, incoming)
  assert.deepEqual(current, saved(here))
  assert.deepEqual(incoming, saved(file))
  assert.deepEqual(decode(JSON.stringify(result.state)), result.state)
  const again = supplement(result.state, incoming)
  assert.equal(again.state, result.state)
  assert.equal(again.full, result.full)
  assert.deepEqual(again.rows, result.rows.map(r => ({ ...r, here: r.here + r.added, added: 0 })))
  return result
}

test('incident transfers add only learner texts, retaining decisions and local credit without mixing attempts',()=>{
  const blank={stage:0 as const,selected:[],initial:-1,revised:-1,observation:'',hypothesis:'',note:''}
  const words={observation:'Die Antwort erscheint erst nach sieben Sekunden.',hypothesis:'Vielleicht wartet der Dienst auf die Verbindung.',note:'Prüft bitte die Protokolle.'}
  const previous={...blank,stage:1 as const,selected:[1,3],day:local}
  const incoming={...words,selected:[0,3,5],stage:4 as const,initial:1,revised:0,day}
  const used={...blank,observation:'Eine erste Beobachtung.'}
  const {state,rows}=transfer({incidents:{quote:previous,wiederholung:used}},
    {incidents:{buchung:incoming,quote:incoming,wiederholung:incoming}})
  assert.equal(rows.find(r=>r.label==='Laborentwürfe')?.added,2)
  assert.deepEqual(state.incidents,{buchung:{...blank,...words},quote:{...previous,...words},wiederholung:used})
  assert.deepEqual(state.days,{})
})

test('legacy profiles, whitespace and progress alone produce an empty five-row preview', () => {
  const { state, rows, full } = transfer({}, {
    name: 'Fremder Name', focus: 'azure', goal: 12, days: { [day]: 9 },
    done: { 'azure-01/reading': true }, pinnedTasks: ['lesen:hof'],
    drafts: { 'code-01': '  ' }, writingOriginals: { 'code-02': '\n' },
    courseSentences: { 'code-1': '\t' },
    javascript: { porto: { source: '', gap: ' ', note: '', day } },
    sql: { 'ticket-filter': { query: '\n', day } },
    yaml: { parallel: { source: '', comment: ' ', day } },
    git: { ticket: { commands: [], note: '', gap: ' ', day } },
    reader: { hof: { draft: ' ', responses: [], pinned: [2], readDay: day, best: 4 } },
    radio: { markt: { notes: '', reply: ' ', choices: [0, 1, 0], checked: true, withText: true, day, best: 3 } },
    talks: { ruhe: { notes: ['', '', ' ', ''] } },
  })
  assert.deepEqual(state, initial())
  assert.deepEqual(rows, ['Eigene Karten', 'Lektionstexte', 'Kurssätze', 'Laborentwürfe', 'Weitere Notizen']
    .map(label => ({ label, here: 0, file: 0, added: 0 })))
  assert.equal(full, false)
})

test('only new IDs and new normalized pairs enter the deck, preserving schedules and local plan references', () => {
  const first = card(1, { term: 'die Prüfung', meaning: 'the exam' })
  const next = card(4, { term: 'die Prüfung', meaning: 'test', day, retryAfter: 1500,
    review: { level: 2, due: 3000 }, origin: 'lesen/hof', example: 'Die Prüfung beginnt.', gap: 'Prüfung' })
  const current: Partial<State> = {
    own: [first], days: { [local]: 3 },
    plan: { day: local, focus: 'code', items: [{ kind: 'own', id: first.id, reason: 'due' }], marks: {} },
  }
  const { state, rows, full } = transfer(current, {
    own: [card(1), card(3, { term: 'DIE  prüfung', meaning: 'THE  EXAM', track: 'azure' }), next],
    days: { [day]: 5 },
  })
  assert.deepEqual(state, { ...saved(current), own: [first, next] })
  assert.deepEqual(rows[0], { label: 'Eigene Karten', here: 1, file: 3, added: 1 })
  assert.equal(full, false)
})

test('the card limit applies after deduplication and never blocks unrelated work', () => {
  const own = Array.from({ length: ownLimits.cards - 1 }, (_, i) => card(i))
  const next = card(500)
  const { state, rows, full } = transfer({ own }, {
    own: [card(0), next, card(501)], courseSentences: { 'azure-1': 'Wir brauchen einen Plan.' },
  })
  assert.equal(full, true)
  assert.deepEqual(state.own, [...own, next])
  assert.equal(rows[0].added, 1)
  assert.equal(rows[2].added, 1)
  assert.equal(transfer({ own }, { own: [next] }).full, false)
  assert.equal(transfer(state, { own: [card(0)] }).full, false)
})

test('count a text and its first version once, protecting either existing half from mixing', () => {
  const { state, rows } = transfer({
    drafts: { 'code-01': 'Entwurf hier', 'code-03': ' ' },
    writingOriginals: { 'code-02': 'Erste Fassung hier' },
    courseSentences: { 'code-1': 'Schon da.', 'azure-2': ' ' },
  }, {
    drafts: { 'code-02': 'Gehört zu einem anderen Text', 'code-03': 'Neue Fassung\n' },
    writingOriginals: { 'code-01': 'Unpassend', 'code-03': 'Erste Fassung', 'code-04': 'Nur die erste' },
    courseSentences: { 'code-1': 'Anderer Satz.', 'azure-2': 'Neu.' },
  })
  assert.deepEqual(state.drafts, { 'code-01': 'Entwurf hier', 'code-03': 'Neue Fassung\n' })
  assert.deepEqual(state.writingOriginals, {
    'code-02': 'Erste Fassung hier', 'code-03': 'Erste Fassung', 'code-04': 'Nur die erste',
  })
  assert.deepEqual(state.courseSentences, { 'code-1': 'Schon da.', 'azure-2': 'Neu.' })
  assert.deepEqual(rows[1], { label: 'Lektionstexte', here: 2, file: 4, added: 2 })
  assert.deepEqual(rows[2], { label: 'Kurssätze', here: 1, file: 2, added: 1 })
})

test('all four lab families transfer as inert drafts, preserving local dates and paired work', () => {
  const source = 'throw new Error("Nur Text")\r\n'
  const current: Partial<State> = {
    javascript: { porto: { source: '', gap: '', note: 'Meine Notiz' }, seite: { source: '', gap: '', note: '', day: local } },
    sql: { 'ticket-filter': { query: 'SELECT 1' }, 'lauf-summe': { query: ' ', day: local } },
    yaml: { chain: { source: '', comment: 'Meine Erklärung' }, parallel: { source: '', day: local } },
    git: { versand: { commands: [], note: '', gap: 'wurde' }, ticket: { commands: [], note: '', day: local } },
  }
  const js = { source, gap: 'prüfe', note: 'Neuer Text', day }
  const sql = { query: 'SELECT 2', day }
  const yaml = { source: 'trigger: none', comment: 'Manuell', day }
  const git = { commands: ['git add test.ts'], note: 'Ein Test', gap: 'damit', day }
  const { state, rows } = transfer(current, {
    javascript: { porto: js, seite: js, tests: js },
    sql: { 'ticket-filter': sql, 'lauf-summe': sql, 'kino-belegung': sql },
    yaml: { chain: yaml, parallel: yaml, diagnostics: { source: '', comment: 'Notiz', day } },
    git: { versand: git, ticket: git, schnell: { commands: ['git merge --ff-only test'], note: '', day } },
  })
  const text = { source: source.replace('\r\n', '\n'), gap: js.gap, note: js.note }
  assert.deepEqual(state.javascript, { ...current.javascript, seite: { ...text, day: local }, tests: text })
  assert.deepEqual(state.sql, { ...current.sql, 'lauf-summe': { ...sql, day: local }, 'kino-belegung': { query: sql.query } })
  assert.deepEqual(state.yaml, { ...current.yaml, parallel: { ...yaml, day: local }, diagnostics: { source: '', comment: 'Notiz' } })
  assert.deepEqual(state.git, { ...current.git, ticket: { ...git, day: local }, schnell: { commands: ['git merge --ff-only test'], note: '' } })
  assert.deepEqual(rows[3], { label: 'Laborentwürfe', here: 4, file: 12, added: 8 })
  assert.deepEqual(state.days, {})
})

test('reading, talks and radio keep local attempts, never importing scores or mixing paired notes', () => {
  const last = { day, seconds: 85, reply: 20, question: 1 as const, marks: [true, false, false, true] }
  const existing = { draft: '', pinned: [2], responses: [{ choice: 1, paragraph: 0 }], readDay: local, best: 4 }
  const checked = { notes: '', reply: '', choices: [0, 1, 1], checked: true, withText: false, best: 2, unaided: 1, day: local }
  const localNotes = { notes: ['', '', '', 'Fazit'] }
  const attempt = { ...last, day: local }
  const article = { draft: 'Meine Zusammenfassung', pinned: [3], responses: [], readDay: day, best: 6, writingDay: day }
  const recording = { ...checked, notes: 'Wichtig', reply: 'Einverstanden', best: 3, day }
  const talk = { notes: ['Einstieg', 'Kosten', 'Nutzen', ''], last }
  const { state, rows } = transfer({
    reader: { hof: existing }, talks: { ruhe: localNotes, platz: { notes: ['', '', '', ''], last: attempt } },
    radio: { markt: checked, nachtbus: { ...checked, reply: 'Bleibt hier' } },
  }, {
    reader: { hof: article, suche: article }, talks: { ruhe: talk, platz: talk, planung: talk },
    radio: { markt: recording, nachtbus: recording, fehlalarm: recording },
  })
  assert.deepEqual(state.reader, {
    hof: { ...existing, draft: article.draft }, suche: { draft: article.draft, pinned: [], responses: [] },
  })
  assert.deepEqual(state.talks, { ruhe: localNotes, platz: { notes: talk.notes, last: attempt }, planung: { notes: talk.notes } })
  assert.deepEqual(state.radio, {
    markt: { ...checked, notes: recording.notes, reply: recording.reply }, nachtbus: { ...checked, reply: 'Bleibt hier' },
    fehlalarm: { notes: recording.notes, reply: recording.reply, choices: [-1, -1, -1], checked: false, withText: false },
  })
  assert.deepEqual(rows[4], { label: 'Weitere Notizen', here: 2, file: 8, added: 6 })
})
