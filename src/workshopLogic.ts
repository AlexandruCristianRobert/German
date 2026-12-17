import { accepted, localDay, storageKey } from './learning'

export type Selection = readonly [number, number]
interface Result { input: string; expected: string; actual: string; ok: boolean }
interface Task {
  lesson: string
  title: string
  language: string
  goal: string
  parts: [string, string, string]
  start: Selection
  solution: Selection
  explain: string
  review: { instruction: string; sentence: string; answers: string[]; explain: string }
}
interface Field<T> { label: string; values: Record<string, T> }

// Only predefined operations are executable. Each fragment and its behavior
// live in the same entry, and the displayed program uses those same keys.
function task<A, B>(info: Task, first: Field<A>, second: Field<B>, execute: (a: A, b: B) => Result[]) {
  const fields = [first, second].map(f => ({ label: f.label, choices: Object.keys(f.values) }))
  function fragments([a, b]: Selection) {
    const left = fields[0].choices[a]
    const right = fields[1].choices[b]
    if (left === undefined || right === undefined) throw new RangeError('Ungültiger Codebaustein')
    return [left, right]
  }
  return {
    ...info, fields, fragments,
    run(choice: Selection) {
      const [left, right] = fragments(choice)
      return execute(first.values[left], second.values[right])
    },
  }
}

function check(input: string, expected: unknown, actual: unknown): Result {
  const display = (x: unknown) => Array.isArray(x) ? '[' + x.join(', ') + ']' : String(x)
  const ok = expected === actual || (Array.isArray(expected) && Array.isArray(actual) &&
    expected.length === actual.length && expected.every((n, i) => n === actual[i]))
  return { input, expected: display(expected), actual: display(actual), ok }
}

type Price = number | undefined | null
const prices: [Price, number][] = [[0, 0], [4, 4], [undefined, 5], [null, 5]]
const shipping = task<(price: Price, fallback: number) => Price, number>({
  lesson: 'code-01', title: 'Kostenloser Versand', language: 'TypeScript',
  goal: 'Ein Paket für null Euro kostet an der Kasse plötzlich Porto. Behalte jeden angegebenen Preis bei. Fehlt der Preis (null oder undefined), gelten fünf Euro.',
  parts: ['function shipping(price?: number | null) {\n  return price ', ' ', '\n}'],
  start: [0, 1], solution: [2, 1],
  explain: 'Die Zahl 0 ist ein gültiger Preis. Der Operator || ersetzt sie trotzdem. Mit ?? greift der Ersatzwert nur bei null und undefined.',
  review: {
    instruction: 'Bitte mit „können“ im Konjunktiv II um einen weiteren Test.',
    sentence: '___ du bitte noch prüfen, ob der Versand bei einem Preis von 0 Euro kostenlos bleibt?',
    answers: ['Könntest'],
    explain: '„Könntest du …?“ klingt im Review höflich. Der Infinitiv „prüfen“ folgt auf „bitte noch“.',
  },
}, {
  label: 'Operator', values: {
    '||': (p, fallback) => p || fallback,
    '&&': (p, fallback) => p && fallback,
    '??': (p, fallback) => p ?? fallback,
  },
}, {
  label: 'Ersatzwert in Euro', values: { '0': 0, '5': 5, '7': 7 },
}, (apply, fallback) => prices.map(([price, expected]) =>
  check('shipping(' + String(price) + ')', expected, apply(price, fallback))))

// One left-hand row per hall. Each number is the primary key of an
// active reservation. A null element represents a padded LEFT JOIN row.
type Joined = (number | null)[]
const halls = [
  { label: '2 Buchungen', active: [1, 2], expected: 2 },
  { label: '1 aktiv, 1 storniert', active: [3], expected: 1 },
  { label: 'Nur Stornierungen', active: [], expected: 0 },
  { label: 'Keine Buchung', active: [], expected: 0 },
]
const reservations = task<(rows: Joined) => number, (active: number[]) => Joined>({
  lesson: 'code-03', title: 'Leere Kinosäle', language: 'SQL',
  goal: 'Zeige jeden Saal mit der Anzahl seiner aktiven Reservierungen. Auch ein leerer Saal braucht eine Zeile mit der Zahl 0. Jede Reservierung besitzt eine eindeutige ID.',
  parts: ["SELECT s.id, ", "\nFROM saal AS s\n", " reservierung AS r\n  ON r.saal_id = s.id\n  AND r.status = 'aktiv'\nGROUP BY s.id;"],
  start: [0, 1], solution: [1, 0],
  explain: 'LEFT JOIN erhält auch Säle ohne Treffer. Die ergänzte Zeile enthält für r.id den Wert NULL. COUNT(r.id) überspringt ihn, während COUNT(*) die ganze Zeile zählt.',
  review: {
    instruction: 'Beziehe dich mit einem Relativpronomen auf „die Säle“.',
    sentence: 'Mir fehlen noch die Säle, in ___ niemand einen Platz reserviert hat.',
    answers: ['denen', 'welchen'],
    explain: 'Bei einer Ortsangabe verlangt „in“ den Dativ. Das Bezugswort „Säle“ steht im Plural, daher passt „in denen“.',
  },
}, {
  label: 'Zählweise', values: {
    'COUNT(*)': rows => rows.length,
    'COUNT(r.id)': rows => rows.filter(id => id !== null).length,
    'COUNT(DISTINCT r.saal_id)': rows => rows.some(id => id !== null) ? 1 : 0,
  },
}, {
  label: 'Verknüpfung', values: {
    'LEFT JOIN': active => active.length ? active : [null],
    'INNER JOIN': active => active,
  },
}, (count, join) => halls.map(({ label, active, expected }) => {
  const rows = join(active)
  return check(label, expected, rows.length ? count(rows) : 'Zeile fehlt')
}))

const deliveries: [number[], number[]][] = [
  [[8, 3, 8, 5, 2], [8, 8, 2]],
  [[1, 4, 2], [1, 4, 2]],
  [[3, 5], []],
  [[7], [7]],
]
const mailing = task<(values: number[]) => number[], (n: number, excluded: Set<number>) => boolean>({
  lesson: 'code-07', title: 'Die Sperrliste', language: 'Python',
  goal: 'Die Nummern 3 und 5 sind gesperrt. Filtere sie aus der Empfängerliste. Die übrigen Nummern müssen in der ursprünglichen Reihenfolge stehen. Auch doppelte Einträge bleiben erhalten.',
  parts: ['def allowed(numbers):\n    blocked = {3, 5}\n    return [n for n in ', '\n            if n ', ' blocked]'],
  start: [0, 0], solution: [1, 1],
  explain: 'Die Schleife durchläuft numbers direkt und behält dadurch die Reihenfolge bei. Mit not in überspringt sie die gesperrten Nummern. Die Menge dient nur zum Nachschlagen.',
  review: {
    instruction: 'Verbinde die Handlung mit ihrem Zweck. Ergänze die Infinitivgruppe.',
    sentence: 'Lass uns die Eingabeliste direkt durchlaufen, ___ die Reihenfolge beizubehalten.',
    answers: ['um'],
    explain: '„Um … zu“ beschreibt ein Ziel. Bei „beibehalten“ steht das „zu“ zwischen „bei“ und „behalten“.',
  },
}, {
  label: 'Reihenfolge', values: {
    'sorted(numbers)': ns => [...ns].sort((a, b) => a - b),
    numbers: ns => ns,
    'reversed(numbers)': ns => [...ns].reverse(),
  },
}, {
  label: 'Filter', values: {
    in: (n, blocked) => blocked.has(n),
    'not in': (n, blocked) => !blocked.has(n),
  },
}, (order, include) => {
  const blocked = new Set([3, 5])
  return deliveries.map(([input, expected]) =>
    check('[' + input.join(', ') + ']', expected, order(input).filter(n => include(n, blocked))))
})

const orders: [number[], number, number[]][] = [
  [[2, 3, 4], 6, [2, 4]],
  [[1, 3], 8, []],
  [[2, 4], 7, [2, 4]],
  [[], 1, []],
]
type Query = () => number[]
const snapshot = task<(id: number) => boolean, (query: Query) => Query>({
  lesson: 'code-08', title: 'Stand bei Schichtbeginn', language: 'C#',
  goal: 'Gib alle geraden Auftragsnummern vom Schichtbeginn aus. Eine Nummer, die später eingeht, darf nie im Ergebnis stehen. In den Testfällen steht sie hinter dem Pluszeichen.',
  parts: ['int[] Report(List<int> ids, int next) {\n    var result = ids\n        .Where(id => id % 2 ', ' 0)\n        ', ';\n    ids.Add(next);\n    return result.ToArray();\n}'],
  start: [1, 0], solution: [1, 2],
  explain: 'Mit == 0 bleiben die geraden Nummern übrig. ToList() wertet den Filter sofort aus. AsEnumerable() liest die Daten erst bei ToArray(), wenn der neue Auftrag schon vorliegt.',
  review: {
    instruction: 'Beschreibe mit dem Plusquamperfekt von „hinzufügen“, was vor dem Auslesen geschehen war.',
    sentence: 'Als die Abfrage ausgeführt wurde, ___ der Dienst schon eine weitere Nummer hinzugefügt.',
    answers: ['hatte'],
    explain: '„Hatte … hinzugefügt“ kennzeichnet die frühere Handlung. Nach dem vorangestellten Nebensatz folgt im Hauptsatz direkt das finite Verb.',
  },
}, {
  label: 'Vergleich mit 0', values: { '!=': id => id % 2 !== 0, '==': id => id % 2 === 0 },
}, {
  label: 'Auswertung', values: {
    '.AsEnumerable()': query => query,
    '.Take(1)': query => () => query().slice(0, 1),
    '.ToList()': query => {
      const copy = query()
      return () => copy
    },
  },
}, (include, evaluate) => orders.map(([input, next, expected]) => {
  const ids = [...input]
  const result = evaluate(() => ids.filter(include))
  ids.push(next)
  return check('[' + input.join(', ') + '] + ' + next, expected, result())
}))

// All letters are from March of the same year, so the day suffices as the date key.
const letters = [[10, 10], [10, 9], [10, 8], [10, 7], [9, 6], [9, 5], [9, 4], [8, 3]]
const cursors: [number, number, number[]][] = [
  [10, 9, [8, 7]], [10, 7, [6, 5]], [9, 5, [4, 3]], [8, 3, []],
]
const archive = task<(nr: number, cursor: number) => boolean, (a: number, b: number) => number>({
  lesson: 'code-09', title: 'Seitenwechsel im Archiv', language: 'SQL',
  goal: 'Lade jeweils die nächsten zwei Briefnummern nach dem letzten sichtbaren Brief. Neuere Tage und höhere Nummern stehen vorn. Am 10. März erschienen die Nummern 10 bis 7, am 9. März 6 bis 4 und am 8. März nur die 3.',
  parts: ['SELECT nr FROM brief\nWHERE tag < :tag\n   OR (tag = :tag AND nr ', ' :nr)\nORDER BY tag DESC, nr ', '\nLIMIT 2;'],
  start: [2, 0], solution: [0, 1],
  explain: 'Der zuletzt sichtbare Brief darf nicht noch einmal erscheinen. Ein striktes < erfasst nur kleinere Nummern desselben Tages. DESC sortiert auch innerhalb eines Tages absteigend.',
  review: {
    instruction: 'Ergänze das Relativpronomen im Genitiv Plural.',
    sentence: 'Bitte prüfe auch die Briefe, ___ Datum mit dem des letzten Treffers übereinstimmt.',
    answers: ['deren'],
    explain: '„Deren“ drückt Zugehörigkeit aus. Hier ist es das Datum der Briefe. Bei nur einem Brief hieße es „dessen Datum“.',
  },
}, {
  label: 'Nummern am selben Tag', values: {
    '<': (id, cursor) => id < cursor,
    '>': (id, cursor) => id > cursor,
    '<=': (id, cursor) => id <= cursor,
  },
}, {
  label: 'Sortierung der Nummern', values: { ASC: (a, b) => a - b, DESC: (a, b) => b - a },
}, (include, compare) => cursors.map(([day, nr, expected]) => {
  const page = letters.filter(([d, id]) => d < day || (d === day && include(id, nr)))
    .sort(([d1, n1], [d2, n2]) => d2 - d1 || compare(n1, n2))
    .slice(0, 2).map(([, id]) => id)
  return check('Nach Nr. ' + nr + ' am ' + day + '. März', expected, page)
}))

export const challenges = [shipping, reservations, mailing, snapshot, archive]
export type Challenge = typeof challenges[number]

export function solved(item: Challenge, selection: Selection, answer: string) {
  return accepted(answer, item.review.answers) && item.run(selection).every(test => test.ok)
}

// Keep five compact date markers apart from lesson results. Solving a
// workshop task must never mark its source lesson's quiz as complete.
export function dailyCredits(storage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  const memory = new Map<string, string>()
  const key = (item: Challenge) => storageKey + '.workshop.' + item.lesson
  function done(item: Challenge, date: Date) {
    const day = localDay(date)
    if (memory.get(key(item)) === day) return true
    try { return storage().getItem(key(item)) === day }
    catch { return false }
  }
  function submit(item: Challenge, selection: Selection, answer: string, date: Date) {
    if (!solved(item, selection, answer)) return 'retry'
    if (done(item, date)) return 'practiced'
    const day = localDay(date)
    memory.set(key(item), day)
    try { storage().setItem(key(item), day) } catch { /* The in-memory marker still prevents double credit. */ }
    return 'credited'
  }
  return { done, submit }
}
