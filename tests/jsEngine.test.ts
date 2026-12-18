import assert from 'node:assert/strict'
import test from 'node:test'
import variant from '@jitl/quickjs-wasmfile-release-sync'
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core'
import { runJs } from '../src/jsEngine'
import { jsLimits, type JsRun, type JsValue } from '../src/jsTypes'

// Use the same WebAssembly interpreter as the application, with no worker,
// network loader, host callbacks or JavaScript execution in the test realm.
const engine = await newQuickJSWASMModuleFromVariant(variant)
const run = (source: string, inputs: JsValue[] = [null], entry = 'solve') => runJs(engine, { source, entry, inputs })
const single = (source: string, input: JsValue = null) => run(source, [input])[0]
const returning = (expression: string) => single('function solve(x) { return ' + expression + ' }')
const ok = (output: JsValue, logs: string[] = []) => ({ output: JSON.stringify(output), logs })
function failed(result: JsRun, pattern = /./) {
  assert.equal(result.output, undefined)
  assert.match(result.error ?? '', pattern)
  assert.ok(result.error!.length < 400)
  assert.ok(Array.isArray(result.logs))
}

test('scalar results retain JSON type, escaping, Unicode and a literal NUL', () => {
  const inputs = [0, false, true, null, '', 2.5, '2.5', 'Ärger\0😀\n„Hilfe“', '"; throw 1; //']
  assert.deepEqual(run('function solve(x) { return x }', inputs), inputs.map(value => ok(value)))
  assert.deepEqual(returning('[null, 1, "1", false, "ü"]'), ok([null, 1, '1', false, 'ü']))
  assert.deepEqual(returning('[]'), ok([]))
})

test('arrow expressions, map, set, regex and normalization support real exercises', () => {
  const input = { ids: ['Ho\u0308he', 'Höhe', 'Test', 'Test'], ignored: ['Test'] }
  const code = [
    'const wörter = ({ids, ignored}) => {',
    '  const once = new Set(ids.map(s => s.normalize("NFC")))',
    '  return [...once].filter(s => !ignored.includes(s) && /^H/.test(s))',
    '}',
  ].join('\n')
  assert.deepEqual(run(code, [input], 'wörter'), [ok(['Höhe'])])
  assert.deepEqual(single('const solve = p => new Map(p).get("x")', [['x', 34]]), ok(34))
})

test('every case has a fresh runtime, one argument and a fresh copy of the input', () => {
  const input = { names: ['Rike'] }
  const source = [
    'let count = 0',
    'function solve(x) {',
    '  console.log(++count)',
    '  x.names.push("Sam")',
    '  return [arguments.length, x.names.length, !!globalThis.seen, globalThis.seen = 1]',
    '}',
  ].join('\n')
  const expected = ok([1, 2, false, 1], ['1'])
  assert.deepEqual(run(source, [input, input, input]), [expected, expected, expected])
  assert.deepEqual(input, { names: ['Rike'] })
  const data = JSON.parse('{"__proto__":{"label":"nur Daten"},"constructor":"gelb"}')
  assert.deepEqual(single('const solve = x => [Object.hasOwn(x, "__proto__"), x.__proto__.label, x.constructor, "label" in {}]', data),
    ok([true, 'nur Daten', 'gelb', false]))
})

test('the language realm has no host bindings or import loader', () => {
  const globals = ['fetch', 'XMLHttpRequest', 'WebSocket', 'postMessage', 'self', 'window', 'document', 'navigator',
    'localStorage', 'process', 'require', 'Deno', 'Bun', 'setTimeout', 'Worker', 'WebAssembly', 'Proxy', 'Atomics']
  assert.deepEqual(returning('[' + globals.map(name => 'typeof ' + name).join(',') + ']'),
    ok(globals.map(() => 'undefined')))
  failed(single('import x from "nicht-vorhanden"; const solve = () => x'))
  failed(returning('import("nicht-vorhanden")'))
  assert.deepEqual(returning('typeof console.log'), ok('function'))
})

test('the entry is a single identifier referring to a learner function, not an expression or an inherited built-in', () => {
  for (const entry of ['', 'solve()', 'solve.x', 'solve; 42', 'solve\n()', 'solve + other', 'x'.repeat(65)]) {
    failed(run('function solve() { return 1 }', [0], entry)[0], /Funktionsnamen/)
  }
  for (const entry of ['missing', 'String', 'eval']) failed(run('let other = 1', [42], entry)[0], /Definiere/)
  failed(single('const solve = 2'), /Definiere/)
  assert.deepEqual(run('const $f_1 = x => x', [7], '$f_1'), [ok(7)])
})

test('diagnostics identify actual source lines without wrapper offsets and keep logs from before a failure', () => {
  failed(single('function solve(x) {\n  const a = 0\n  return )\n}'), /Syntaxfehler in Zeile 3/)
  const result = single('function solve(x) {\n console.log("vorher")\n return x.foo\n}')
  failed(result, /Zeile 3/)
  assert.deepEqual(result.logs, ['vorher'])
  const thrown = single('const solve = x => {\n throw new Error("Unbekannte Eingabe")\n}')
  failed(thrown, /Zeile 2.*Unbekannte Eingabe/)
  failed(single('throw "Fehler beim Start"'), /Fehler beim Start/)
})

test('rejects unsupported return values before JSON can coerce them into plausible answers', () => {
  for (const value of ['NaN', 'Infinity', '-Infinity', '[0,NaN]']) failed(returning(value), /unendliche/)
  for (const value of ['{}', '[[1]]', '[{}]', 'new Set()', '1n', 'Symbol()', '() => 3', '[() => 2]']) failed(returning(value))
  for (const value of ['[undefined]', 'Array(3)', '[1,,3]']) failed(returning(value), /Lücken/)
  failed(single('function solve(x) {}'), /return/)
  failed(single('async function solve(x) { return x }'), /synchron/)
  failed(returning('Promise.resolve(2)'), /synchron/)
  failed(single('const solve = x => { Promise.resolve().then(() => 3); return 1 }'), /synchron/)
})

test('console.log is local, bounded and formats nested structures without coercion hooks', () => {
  const sample = single('function solve(x){ console.log("Wert", x, true, null); console.log([1,2]); return 3 }', { a: 12 })
  assert.deepEqual(sample, ok(3, ['Wert {"a": 12} true null', '[1, 2]']))
  assert.deepEqual(single('function solve(){ console.log([1,,3], Array(2)); return 1 }'),
    ok(1, ['[1, <Lücke>, 3] [<Lücke>, <Lücke>]']))
  const many = single('function solve(){ for(let i=0;i<100;i++) console.log(i,"ä".repeat(900)); return 1 }')
  assert.equal(many.output, '1')
  assert.equal(many.logs.length, 8)
  assert.ok(many.logs.every((line, i) => line.length <= 160 && line.startsWith(i + ' ')))
  const control = single('function solve() { console.log("Hallo\\nWelt\\u0000!"); return true }')
  assert.deepEqual(control, ok(true, ['Hallo Welt !']))
})

test('getters, cyclic values, toJSON and modified guest intrinsics do not control the result channel', () => {
  const logged = single(`function solve() {
    const obj = { get secret() { throw Error("getter") }, toJSON() { throw Error("json") } }
    obj.self = obj
    console.log(obj)
    return 7
  }`)
  assert.equal(logged.output, '7')
  assert.ok(logged.logs[0].includes('secret'))
  failed(single('function solve(){ const a = []; Object.defineProperty(a, 0, {get(){throw 42}}); return a }'), /Lücken/)
  failed(single('function solve(){ Array.prototype[0]=1; return Array(1) }'), /Lücken/)
  assert.deepEqual(single(`function solve() {
    Array.prototype.toJSON = () => 99
    JSON.stringify = () => '99'
    Array.isArray = () => false
    Object.getOwnPropertyDescriptor = () => ({ value: 99 })
    console.log("echt")
    return [1, 2]
  }`), ok([1, 2], ['echt']))
})

test('exceptions may be arbitrary values, with no host conversion, unbounded leak or getter execution', () => {
  for (const value of ['undefined', 'null', 'Symbol()', '1n', '42',
    '{get message(){throw 1},get stack(){throw 2},toString(){throw 3}}',
    '(() => {const a={};a.self=a;return a})()',
    'new Error("x".repeat(70000))']) {
    failed(single('function solve() { throw ' + value + ' }'), /Fehler beim Ausführen/)
  }
  assert.deepEqual(returning('"danach"'), ok('danach'))
})

test('input, source, case and encoded output limits are inclusive', () => {
  const source = 'const solve = x => x'.padEnd(jsLimits.source, ' ')
  const value = 'a'.repeat(jsLimits.input - 2)
  assert.deepEqual(single(source, value), ok(value))
  failed(single(source + ' '), /3000/)
  failed(single(source, value + 'a'), /900/)
  failed(single(' '), /JavaScript/)
  failed(single('function solve() {}\0'), /JavaScript/)
  assert.deepEqual(returning('"ü".repeat(' + (jsLimits.output - 2) + ')'), ok('ü'.repeat(jsLimits.output - 2)))
  for (const output of ['"ü".repeat(999)', '"\\n".repeat(500)', 'Array(500).fill(0)', 'Array(10000000)']) {
    failed(returning(output), /zu lang/)
  }
  assert.deepEqual(run(source, []), [])
  assert.equal(run(source, Array(12).fill(0)).length, 12)
  failed(run(source, Array(13).fill(0))[0], /Testfälle/)
})

test('invalid inputs never trigger host accessors or serializers, and adjacent cases can still run', () => {
  let touched = false
  const getter = { get x() { touched = true; return 1 } }
  const serializer = { toJSON() { touched = true; return 'x' } } as unknown as JsValue
  const loop: JsValue[] = []
  loop.push(loop)
  let deep: JsValue = 0
  for (let i = 0; i < 21; i++) deep = [deep]
  const results = run('const solve = x => true', [getter, serializer, loop, deep, Infinity, NaN, Array(3), null])
  assert.equal(touched, false)
  for (const row of results.slice(0, -1)) failed(row, /JSON/)
  assert.deepEqual(results.at(-1), ok(true))
})

test('interrupts initialization, non-terminating calls, deep recursion and excessive allocation in isolated guests', () => {
  failed(single('while (true) {}'), /Zeitlimit/)
  const results = run('function solve(x){ if(x) while(true){}; return 4 }', [true, false])
  failed(results[0], /Zeitlimit/)
  assert.deepEqual(results[1], ok(4))
  failed(single('function solve() { return solve() }'), /Speicher|Zeitlimit/)
  failed(returning('Array(5000000).fill(2)'), /Speicher|Zeitlimit/)
  assert.deepEqual(returning('1 + 1'), ok(2))
})
