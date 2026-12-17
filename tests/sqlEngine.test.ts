import test from 'node:test'
import assert from 'node:assert/strict'
import initSqlJs from 'sql.js'
import { evaluateSql, maxQueryLength } from '../src/sqlEngine'
import { sqlExercises, type SqlExercise } from '../src/content/sql'

const SQL = await initSqlJs()
const exercise: SqlExercise = {
  id: 'check', lesson: 'code-03', title: 'Probe', goal: '', concept: '', why: '', hint: '',
  german: { sentence: '___', answers: ['Test'], hint: '', why: '' },
  schema: 'CREATE TABLE stadt (id INTEGER PRIMARY KEY, ort TEXT); CREATE TABLE ziel (nr INTEGER);',
  datasets: [
    { label: 'Mit Ziel', insert: "INSERT INTO stadt VALUES (1, 'Köln'), (2, NULL), (3, 'Graz'); INSERT INTO ziel VALUES (3);" },
    { label: 'Ohne Ziel', insert: "INSERT INTO stadt VALUES (1, 'Bern');" },
  ],
  solution: 'SELECT id, ort FROM stadt WHERE NOT EXISTS (SELECT 1 FROM ziel WHERE nr = id) ORDER BY id',
  starter: 'SELECT id, ort FROM stadt ORDER BY id',
}
const run = (query: string) => evaluateSql(SQL, exercise, query)

test('Each dataset has its own tables, but only the first sample is visible', () => {
  const result = run(exercise.starter)
  assert.deepEqual(result.tables, [
    { name: 'stadt', data: { columns: ['id', 'ort'], rows: [[1, 'Köln'], [2, null], [3, 'Graz']] } },
    { name: 'ziel', data: { columns: ['nr'], rows: [[3]] } },
  ])
  assert.deepEqual(result.cases.map(c => [c.label, c.ok]), [['Mit Ziel', false], ['Ohne Ziel', true]])
  assert.deepEqual(result.cases[0].expected.rows, [[1, 'Köln'], [2, null]])
  assert.deepEqual(result.cases[1].actual.rows, [[1, 'Bern']])
})

test('Correlated subqueries and equivalent joins agree even if header capitalization differs', () => {
  const query = 'SELECT id AS ID, ort AS "Ort" FROM stadt LEFT JOIN ziel ON id = nr WHERE nr IS NULL ORDER BY id'
  for (const q of [exercise.solution, query]) assert.ok(run(q).cases.every(c => c.ok))
  assert.deepEqual(run(query).cases[0].actual.columns, ['ID', 'Ort'])
})

test('A required alias is part of the result, regardless of capitalization or Unicode composition', () => {
  const example = { ...exercise, solution: 'SELECT COUNT(*) AS "Städte" FROM stadt' }
  const compare = (q: string) => evaluateSql(SQL, example, q).cases
  assert.ok(compare('SELECT COUNT(*) AS "STA\u0308DTE" FROM stadt').every(c => c.ok))
  for (const q of ['SELECT COUNT(*) AS Orte FROM stadt', 'SELECT COUNT(*) FROM stadt']) {
    for (const result of compare(q)) {
      assert.deepEqual(result.actual.rows, result.expected.rows)
      assert.equal(result.ok, false)
    }
  }
})

test('Ordering, duplicates, types, nulls and column counts matter, including for empty results', () => {
  for (const query of [
    exercise.solution + ' DESC',
    'SELECT id, ort FROM stadt WHERE id < 3 UNION ALL SELECT id, ort FROM stadt WHERE id = 1',
    'SELECT CAST(id AS TEXT) AS id, ort FROM stadt WHERE id < 3 ORDER BY id',
    "SELECT id, IFNULL(ort, '') AS ort FROM stadt WHERE id < 3 ORDER BY id",
    'SELECT ort, id FROM stadt WHERE id < 3 ORDER BY id',
  ]) assert.equal(run(query).cases[0].ok, false, query)
  const empty = { ...exercise, solution: 'SELECT id FROM stadt WHERE 0' }
  assert.ok(evaluateSql(SQL, empty, 'SELECT id AS ID FROM stadt WHERE 0').cases.every(c => c.ok))
  assert.ok(evaluateSql(SQL, empty, 'SELECT ort FROM stadt WHERE 0').cases.every(c => !c.ok))
  assert.ok(evaluateSql(SQL, empty, 'SELECT * FROM stadt WHERE 0').cases.every(c => !c.ok))
})

test('Comments and escaped quotes can contain keywords, parameters or semicolons', () => {
  const query = `-- SELECT ;
  /* Kürzel ; */ sElEcT 'Tina''s ; ?' AS "Satz"";ende", 'WITH', 'printf', '/*' ; -- Ende ;`
  assert.deepEqual(run(query).cases[0].actual, {
    columns: ['Satz";ende', "'WITH'", "'printf'", "'/*'"],
    rows: [["Tina's ; ?", 'WITH', 'printf', '/*']],
  })
})

test('Only one read statement is accepted, including when a second is separated by comments', () => {
  for (const q of [
    '', '-- nur ein Kommentar', 'DROP TABLE stadt', 'PRAGMA query_only = OFF',
    '/* Text */ UPDATE stadt SET ort=NULL', 'SELECT 1; SELECT 2', 'SELECT 1;;',
    'SELECT ort FROM stadt; -- Ende\nDELETE FROM stadt', "SELECT 'ö';/* Test */ SELECT 1",
    'SELECT 1\0; SELECT 2', 'WITH a AS (SELECT 1) SELECT * FROM a',
  ]) assert.throws(() => run(q), /genau eine SELECT-Abfrage/, q)
  assert.ok(run(exercise.solution).cases.every(c => c.ok))
})

test('Unsupported parameters, extension hooks and expensive functions are rejected before execution', () => {
  for (const q of ['SELECT ?', 'SELECT :nr', 'SELECT @ort', 'SELECT $id']) {
    assert.throws(() => run(q), /Platzhaltern/)
  }
  for (const q of ["SELECT load_extension('test')", 'SELECT randomblob(8)', 'SELECT "printf" /* Beispiel */ (42)', 'SELECT [zeroblob](8)']) {
    assert.throws(() => run(q), /Funktion.*nicht verfügbar/)
  }
  assert.throws(() => run('SELECT * FROM sqlite_schema'), /Tabellen der Aufgabe/)
  assert.throws(() => run('SELECT x\'01\''), /Binärdaten/)
})

test('Query size, headers, columns, rows, text and numeric output are bounded', () => {
  assert.doesNotThrow(() => run('SELECT 1'.padEnd(maxQueryLength)))
  assert.throws(() => run('SELECT 1'.padEnd(maxQueryLength + 1)), /4\.000 Zeichen/)
  assert.throws(() => run('SELECT 1 AS ' + 'x'.repeat(129)), /Spaltenüberschrift/)
  assert.throws(() => run('SELECT ' + Array(17).fill('1').join(',')), /16 Spalten/)
  const product = 'SELECT 1 FROM stadt a, stadt b, stadt c, stadt d, stadt e'
  assert.equal(run(product + ' LIMIT 100').cases[0].actual.rows.length, 100)
  assert.throws(() => run(product), /100 Zeilen/)
  assert.throws(() => run("SELECT '" + 'x'.repeat(513) + "' AS name"), /512 Zeichen/)
  assert.throws(() => run('SELECT 1e500'), /zu groß/)
})

test('Learners receive German feedback for table, field and syntax errors, then can retry', () => {
  assert.throws(() => run('SELECT * FROM stad'), /Tabelle „stad“/)
  assert.throws(() => run('SELECT orte FROM stadt'), /Spalte „orte“/)
  assert.throws(() => run('SELECT FROM stadt'), /SQL-Syntax/)
  assert.throws(() => run('SELECT id FROM stadt WHERE'), /unvollständig/)
  assert.ok(run(exercise.solution).cases.every(c => c.ok))
})

test('All bundled starter queries run and fail at least one case, and each solution passes every case', () => {
  assert.ok(sqlExercises.length > 0)
  for (const item of sqlExercises) {
    const initial = evaluateSql(SQL, item, item.starter)
    const solved = evaluateSql(SQL, item, item.solution)
    assert.equal(solved.cases.length, item.datasets.length, item.id)
    for (const c of initial.cases) assert.deepEqual(c.actual.columns, c.expected.columns, item.id)
    assert.ok(initial.cases.some(c => !c.ok), item.id)
    assert.ok(solved.cases.every(c => c.ok), item.id)
  }
})
