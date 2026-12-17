import { isAlias, isMap, isScalar, isSeq, parseDocument, type ParsedNode, type ErrorCode } from 'yaml'
import { yamlLimit, type Filter, type JobConfig, type JobsTask, type Parsed, type TriggerConfig, type YamlTask } from './yamlTypes'

class Invalid extends Error {
  constructor(readonly offset: number, message: string) { super(message) }
}

function fail(node: ParsedNode, message: string): never {
  throw new Invalid(node.range[0], message)
}

const syntaxHelp: Partial<Record<ErrorCode, string>> = {
  TAB_AS_INDENT: 'Rücke mit Leerzeichen ein. Tabulatoren sind dafür in YAML nicht zulässig.',
  BAD_INDENT: 'Prüfe die Einrückung. Einträge derselben Liste müssen auf gleicher Höhe beginnen.',
  MULTIPLE_DOCS: 'Verwende nur ein YAML-Dokument. Entferne den zweiten Dokumentanfang.',
  MISSING_CHAR: 'Prüfe, ob Doppelpunkte, Anführungszeichen oder schließende Klammern fehlen.',
  BAD_ALIAS: 'Setze einen einzelnen Stern in Anführungszeichen. Aliase sind hier nicht erlaubt.',
  TAG_RESOLVE_FAILED: 'Entferne das YAML-Tag. Die Übung erwartet einfache Werte.',
  BAD_DQ_ESCAPE: 'Prüfe den Rückstrich im Text oder verwende einfache Anführungszeichen.',
  RESOURCE_EXHAUSTION: 'Vereinfache die verschachtelten Listen und Felder.',
}

// Read only the parsed nodes. Never resolve an alias, convert a map into a JS
// object, expand an expression or pass the entered script to an interpreter.
function check(node: ParsedNode) {
  if (isAlias(node) || node.anchor) {
    fail(node, 'Anker und Aliase sind hier nicht erlaubt. Schreibe Listen aus und setze einen einzelnen Stern in Anführungszeichen.')
  }
  if (node.tag) fail(node, 'Entferne das YAML-Tag. Die Übung erwartet einfache Werte.')
}

function value(node: ParsedNode, name: string): string {
  check(node)
  if (!isScalar(node) || typeof node.value !== 'string' || !node.value.trim()) {
    fail(node, 'Für „' + name + '“ wird ein nicht leerer Text erwartet.')
  }
  if (/\$[({\[]/.test(node.value)) fail(node, 'Verwende feste Werte. Variablen und Ausdrücke sind hier nicht erlaubt.')
  return node.value
}

function fields(node: ParsedNode, allowed: string[], required = allowed) {
  check(node)
  const names = allowed.map(k => '„' + k + '“').join(', ')
  if (!isMap(node)) fail(node, 'Hier werden Felder mit Doppelpunkt erwartet. Zulässig sind ' + names + '.')
  const result = new Map<string, ParsedNode>()
  for (const { key, value: entry } of node.items) {
    const name = value(key, 'Feldname')
    if (!allowed.includes(name)) fail(key, 'Unbekanntes Feld. Zulässig sind hier ' + names + '.')
    if (result.has(name)) fail(key, 'Das Feld „' + name + '“ ist doppelt vorhanden. Fasse die Angaben zusammen.')
    if (!entry) fail(key, 'Ergänze einen Wert für „' + name + '“.')
    result.set(name, entry)
  }
  for (const name of required) {
    if (!result.has(name)) fail(node, 'Das erforderliche Feld „' + name + '“ fehlt.')
  }
  return result
}

function list(node: ParsedNode, name: string, allowEmpty = false): ParsedNode[] {
  check(node)
  if (!isSeq(node)) fail(node, 'Schreibe „' + name + '“ als Liste mit Bindestrichen oder eckigen Klammern.')
  if (!allowEmpty && !node.items.length) fail(node, 'Die Liste „' + name + '“ darf nicht leer sein.')
  return node.items
}

function steps(node: ParsedNode, expected: string) {
  const items = list(node, 'steps')
  if (items.length !== 1) fail(items[1], 'Behalte genau den vorgegebenen Schritt bei.')
  const script = fields(items[0], ['script']).get('script')!
  if (value(script, 'script') !== expected) fail(script, 'Übernimm den vorgegebenen Text unter „script“ unverändert.')
}

type Group = 'branches' | 'paths'
function pattern(node: ParsedNode, group: Group) {
  const text = value(node, group)
  if (text === '*' && group === 'branches' && isScalar(node) &&
    (node.type === 'QUOTE_SINGLE' || node.type === 'QUOTE_DOUBLE')) return text
  const wildcard = group === 'branches' ? '/*' : '/**'
  const prefix = text.endsWith(wildcard)
  const parts = (prefix ? text.slice(0, -wildcard.length) : text).split('/')
  const simple = parts.every(s => /^[a-zA-Z0-9._-]+$/.test(s) && s !== '.' && s !== '..')
  if (group === 'branches') {
    if (!simple || text.startsWith('-') || parts.some(s => s.startsWith('.') || s.endsWith('.') || s.includes('..') || s.endsWith('.lock'))) {
      fail(node, 'Gib einen Zweignamen wie main, ein Muster wie release/* oder einen Stern in Anführungszeichen an.')
    }
  } else if (!simple || (!prefix && !/^.+\.[a-zA-Z0-9_-]+$/.test(parts.at(-1)!))) {
    fail(node, 'Verwende eine Datei mit Endung wie src/app.ts oder ein Verzeichnis wie docs/**. Beginne ohne Schrägstrich.')
  }
  return text
}

function filter(node: ParsedNode, group: Group): Filter {
  const entries = fields(node, ['include', 'exclude'], [])
  if (!entries.size) fail(node, 'Gib unter „' + group + '“ mindestens „include“ oder „exclude“ an.')
  const result: Filter = {}
  const excluded = entries.get('exclude')
  if (excluded) result.exclude = list(excluded, 'exclude').map(n => pattern(n, group))
  const included = entries.get('include')
  if (included) {
    result.include = list(included, 'include').map(n => {
      const match = pattern(n, group)
      const narrower = result.exclude?.some(e => e.endsWith('*') && e !== match &&
        match.startsWith(e.slice(0, e.indexOf('*'))))
      if (narrower) fail(n, 'Dieser Eintrag schließt einen Teil eines ausgeschlossenen Bereichs wieder ein. Vereinfache die Filter für diese Übung.')
      return match
    })
  }
  return result
}

function trigger(node: ParsedNode): TriggerConfig['trigger'] {
  if (isScalar(node)) {
    if (value(node, 'trigger') !== 'none') fail(node, 'Verwende „none“, eine Liste von Zweigen oder einen Filter unter „trigger“.')
    return 'none'
  }
  if (isSeq(node)) return { branches: { include: list(node, 'trigger').map(n => pattern(n, 'branches')) } }
  const entries = fields(node, ['branches', 'paths'], [])
  if (!entries.size) fail(node, 'Ergänze unter „trigger“ einen Filter für „branches“ oder „paths“.')
  const result: Exclude<TriggerConfig['trigger'], 'none'> = {}
  for (const group of ['branches', 'paths'] as const) {
    const entry = entries.get(group)
    if (entry) result[group] = filter(entry, group)
  }
  return result
}

function jobs(node: ParsedNode, task: JobsTask): JobConfig[] {
  const known = (n: ParsedNode) => {
    const name = value(n, 'job')
    if (!Object.hasOwn(task.jobs, name)) fail(n, 'Unbekannter Auftrag. Beachte die Großschreibung von ' + Object.keys(task.jobs).join(', ') + '.')
    return name
  }
  const edges = new Map<string, Map<string, ParsedNode>>()
  const result = list(node, 'jobs').map((item): JobConfig => {
    const fieldsByName = fields(item, ['job', 'dependsOn', 'condition', 'steps'], ['job', 'steps'])
    if(fieldsByName.keys().next().value!=='job')fail(item,'Beginne jeden Eintrag unter „jobs“ mit dem Feld „job“.')
    const name = fieldsByName.get('job')!
    const job = known(name)
    if (edges.has(job)) fail(name, 'Der Auftrag „' + job + '“ kommt doppelt vor.')
    const dependencies = new Map<string, ParsedNode>()
    edges.set(job, dependencies)
    const deps = fieldsByName.get('dependsOn')
    if (deps) {
      for (const n of isSeq(deps) ? list(deps, 'dependsOn', true) : [deps]) {
        const dependency = known(n)
        if (dependencies.has(dependency)) fail(n, 'Nenne jeden Auftrag unter „dependsOn“ nur einmal.')
        dependencies.set(dependency, n)
      }
    }
    const when = fieldsByName.get('condition')
    const condition = when ? value(when, 'condition') : 'succeeded()'
    if (condition !== 'succeeded()' && condition !== 'always()' && condition !== 'failed()') {
      fail(when!, 'Für „condition“ sind hier nur succeeded(), always() und failed() erlaubt.')
    }
    steps(fieldsByName.get('steps')!, task.jobs[job])
    return { job, dependsOn: [...dependencies.keys()], condition }
  })
  for (const job of Object.keys(task.jobs)) {
    if (!edges.has(job)) fail(node, 'Der vorgegebene Auftrag „' + job + '“ fehlt.')
  }
  const active = new Set<string>()
  const done = new Set<string>()
  function visit(job: string) {
    if (done.has(job)) return
    active.add(job)
    for (const [dependency, at] of edges.get(job)!) {
      if (active.has(dependency)) fail(at, 'Diese Abhängigkeit bildet einen Kreis. Prüfe „dependsOn“ bei „' + job + '“.')
      visit(dependency)
    }
    active.delete(job)
    done.add(job)
  }
  for (const job of edges.keys()) visit(job)
  return result
}

export function parsePipeline(task: YamlTask, text: string): Parsed {
  try {
    if (text.length > yamlLimit) throw new Invalid(yamlLimit, 'Kürze die Eingabe auf höchstens ' + yamlLimit + ' Zeichen.')
    if (!text.trim()) throw new Invalid(0, 'Gib zuerst die YAML-Konfiguration ein.')
    const directive = /^%/m.exec(text)
    if (directive) throw new Invalid(directive.index, 'Lass YAML-Direktiven in dieser Übung weg.')
    // Duplicate fields are checked above at the second key's exact range.
    const doc = parseDocument(text, { schema: 'core', merge: false, resolveKnownTags: false, uniqueKeys: false, prettyErrors: false })
    const problem = doc.errors[0] ?? doc.warnings[0]
    if (problem) throw new Invalid(problem.pos[0], syntaxHelp[problem.code] ?? 'Prüfe die YAML-Schreibweise, insbesondere Einrückung, Doppelpunkte und Klammern.')
    if (!doc.contents) throw new Invalid(0, 'Ergänze die YAML-Konfiguration unter den Kommentaren.')
    if (task.kind === 'trigger') {
      const root = fields(doc.contents, ['trigger', 'steps'])
      const config = trigger(root.get('trigger')!)
      steps(root.get('steps')!, task.script)
      return { ok: true, config: { kind: 'trigger', trigger: config } }
    }
    const root = fields(doc.contents, ['jobs'])
    return { ok: true, config: { kind: 'jobs', jobs: jobs(root.get('jobs')!, task) } }
  } catch (error) {
    const issue = error instanceof Invalid ? error : new Invalid(0, 'Prüfe die YAML-Struktur und vereinfache die Verschachtelung.')
    const lines = text.slice(0, issue.offset).split(/\r\n?|\n/)
    return { ok: false, issue: { message: issue.message, line: lines.length, column: lines.at(-1)!.length + 1 } }
  }
}
