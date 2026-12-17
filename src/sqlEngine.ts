import type { Database, SqlJsStatic, SqlValue } from 'sql.js'
import type { SqlExercise } from './content/sql'

export type SqlTable = { columns: string[]; rows: (string | number | null)[][] }
export type SqlRun = {
  tables: { name: string; data: SqlTable }[]
  cases: { label: string; expected: SqlTable; actual: SqlTable; ok: boolean }[]
}

export const maxQueryLength = 4000
const oneSelect = 'Schreibe genau eine SELECT-Abfrage. Änderungen an den Beispieldaten sind nicht erlaubt.'
class QueryError extends Error {}

// Keep quoted names, string literals and comments intact, so a semicolon in
// a label or a comment never ends the query. SQLite still parses the SQL.
const pieces = /\s+|--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|\x60(?:\x60\x60|[^\x60])*\x60|\[[^\]]*\]|[\p{L}\d_]+|./gsu
const comment = /^(?:--|\/\*)/
// Exclude extension hooks and functions capable of building very large values
// before the first row is returned. The worker also enforces a time limit.
const restricted = /^(?:load_extension|eval|readfile|writefile|fts3_tokenizer|randomblob|zeroblob|printf|format|replicate|pad[clr]|group_concat|string_agg|json\w*|hex|replace|concat(?:_ws)?)$/i

function ordersResult(query:string){
  const tokens=(query.match(pieces)??[]).filter(t=>t.trim()&&!comment.test(t))
  let depth=0
  for(const [i,t] of tokens.entries()){
    if(t==='(')depth++
    if(t===')')depth--
    if(depth===0&&t.toUpperCase()==='ORDER'&&tokens[i+1]?.toUpperCase()==='BY')return true
  }
  return false
}

function validate(query: string) {
  if (typeof query !== 'string' || query.includes('\0')) throw new QueryError(oneSelect)
  if (query.length > maxQueryLength) throw new QueryError('Kürze die Abfrage auf höchstens 4.000 Zeichen.')
  const tokens = (query.match(pieces) ?? []).filter(t => t.trim() && !comment.test(t))
  if (tokens.at(-1) === ';') tokens.pop()
  if (tokens[0]?.toUpperCase() !== 'SELECT' || tokens.includes(';')) throw new QueryError(oneSelect)
  for (const [i, token] of tokens.entries()) {
    if (/^['"\x60\[]$/.test(token)) throw new QueryError('Prüfe, ob alle Anführungszeichen und Klammern geschlossen sind.')
    if (/^[?$:@]$/.test(token)) throw new QueryError('Setze konkrete Werte anstelle von Platzhaltern ein.')
    const name = /^['"\x60\[]/.test(token) ? token.slice(1, -1) : token
    if (/^with$/i.test(token)) throw new QueryError('Verwende hier eine Unterabfrage ohne WITH.')
    if (!token.startsWith("'") && /^(?:pragma|sqlite)_/i.test(name)) {
      throw new QueryError('Verwende nur die Tabellen der Aufgabe.')
    }
    if (tokens[i + 1] === '(' && restricted.test(name)) {
      throw new QueryError('Die Funktion „' + name + '“ ist in diesem Labor nicht verfügbar.')
    }
  }
}

function value(cell: SqlValue) {
  if (cell instanceof Uint8Array) throw new QueryError('Gib Text, Zahlen oder NULL aus. Binärdaten sind hier nicht vorgesehen.')
  if (typeof cell === 'string' && cell.length > 512) throw new QueryError('Ein Wert ist länger als 512 Zeichen. Kürze ihn mit substr().')
  if (typeof cell === 'number' && (!Number.isFinite(cell) || Math.abs(cell) > Number.MAX_SAFE_INTEGER)) {
    throw new QueryError('Eine Zahl ist zu groß für den genauen Vergleich. Prüfe die Berechnung.')
  }
  return cell
}

function read(db: Database, sql: string): SqlTable {
  const statement = db.prepare(sql)
  try {
    // prepare() silently ignores trailing statements. Check SQLite's own
    // consumed prefix too, before stepping even once.
    const rest = sql.slice(statement.getSQL().length)
    if (rest.match(pieces)?.some(t => t.trim() && !comment.test(t))) throw new QueryError(oneSelect)
    const columns = statement.getColumnNames()
    if (columns.length > 16) throw new QueryError('Wähle höchstens 16 Spalten aus.')
    if (columns.some(name => name.length > 128)) throw new QueryError('Eine Spaltenüberschrift ist zu lang. Vergib mit AS einen kurzen Namen.')
    const rows: SqlTable['rows'] = []
    while (statement.step()) {
      if (rows.length === 100) throw new QueryError('Mehr als 100 Zeilen. Prüfe die Verknüpfungen oder schränke das Ergebnis mit WHERE oder LIMIT ein.')
      rows.push(statement.get().map(value))
    }
    return { columns, rows }
  } finally {
    statement.free()
  }
}

function matches(expected: SqlTable, actual: SqlTable) {
  const header = (name: string) => name.normalize('NFC').toLocaleLowerCase('de')
  return expected.columns.length === actual.columns.length && expected.rows.length === actual.rows.length &&
    expected.columns.every((name, i) => header(name) === header(actual.columns[i])) &&
    expected.rows.every((row, i) => row.every((cell, j) => cell === actual.rows[i][j]))
}

function samples(db: Database): SqlRun['tables'] {
  const names = read(db, "SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT GLOB 'sqlite_*' ORDER BY rowid")
  return names.rows.map(([entry]) => {
    const name = String(entry)
    return { name, data: read(db, 'SELECT * FROM "' + name.replaceAll('"', '""') + '"') }
  })
}

function explain(error: unknown): Error {
  if (error instanceof QueryError) return error
  const reason = error instanceof Error ? error.message : ''
  const detail = reason.slice(reason.indexOf(':') + 1).trim().slice(0, 100)
  if (reason.startsWith('no such table:')) return new Error('Die Tabelle „' + detail + '“ fehlt. Prüfe die Tabellennamen.')
  if (reason.startsWith('no such column:')) return new Error('Die Spalte „' + detail + '“ fehlt. Prüfe die Namen und Aliase.')
  if (reason.startsWith('no such function:')) return new Error('SQLite kennt die Funktion „' + detail + '“ hier nicht.')
  if (reason.startsWith('ambiguous column name:')) return new Error('Die Spalte „' + detail + '“ ist mehrdeutig. Setze den Tabellennamen oder Alias davor.')
  if (reason.includes('misuse of aggregate')) return new Error('Prüfe die Aggregatfunktion. Bedingungen für Gruppen gehören in HAVING.')
  if (reason.includes('incomplete input')) return new Error('Die Abfrage ist noch unvollständig. Prüfe Spalten, Tabellen und Klammern.')
  if (reason.includes('out of memory') || reason.includes('too complex')) return new Error('Die Abfrage ist zu aufwendig. Vereinfache sie und prüfe die Verknüpfungen.')
  const near = /^near "(.{1,60})": syntax error/.exec(reason)
  if (near) return new Error('Prüfe die SQL-Syntax rund um „' + near[1] + '“.')
  return new Error('SQLite konnte die Abfrage nicht ausführen. Prüfe die Schreibweise und die verwendeten Funktionen.')
}

// Only the bundled exercise supplies schema, inserts and reference solution.
// The caller creates a dedicated sql.js instance in a disposable worker.
export function evaluateSql(SQL: SqlJsStatic, item: SqlExercise, query: string): SqlRun {
  validate(query)
  const run: SqlRun = { tables: [], cases: [] }
  for (const dataset of item.datasets) {
    const db = new SQL.Database()
    try {
      // This cap applies to SQLite allocations throughout the worker instance.
      db.run('PRAGMA hard_heap_limit = 16777216; PRAGMA trusted_schema = OFF;')
      db.run(item.schema)
      db.run(dataset.insert)
      db.run('PRAGMA query_only = ON;')
      if (!run.cases.length) run.tables = samples(db)
      const expected = read(db, item.solution)
      const actual = read(db, query)
      run.cases.push({ label: dataset.label, expected, actual, ok: matches(expected, actual) })
    } catch (error) {
      throw explain(error)
    } finally {
      db.close()
    }
  }
  if(run.cases.every(c=>c.ok)&&ordersResult(item.solution)&&!ordersResult(query)){
    throw new QueryError('Die Werte stimmen. Damit die Reihenfolge auch bei anderen Daten erhalten bleibt, ergänze ORDER BY in der äußeren Abfrage.')
  }
  return run
}
