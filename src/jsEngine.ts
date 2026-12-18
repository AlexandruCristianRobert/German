import { DefaultIntrinsics, Scope, type QuickJSHandle, type QuickJSWASMModule } from 'quickjs-emscripten-core'
import { jsLimits, type JsJob, type JsRun, type JsValue } from './jsTypes'

const caseLimit = 12
const logLimit = 8
const lineLimit = 160
const timeout = 'Das Zeitlimit ist erreicht. Prüfe Schleifen und Abbruchbedingungen.'
const exhausted = 'Die Ausführung wurde abgebrochen. Prüfe den Speicherverbrauch und die Tiefe rekursiver Aufrufe.'
const errors: Record<string, string> = {
  '!missing': 'Die Funktion gibt undefined zurück. Fehlt ein return oder ein Wert?',
  '!finite': 'Das Ergebnis enthält NaN oder eine unendliche Zahl. Prüfe die Berechnung.',
  '!large': 'Das Ergebnis ist zu lang. Erlaubt sind höchstens ' + jsLimits.output + ' Zeichen in JSON.',
  '!array': 'Jede Position der Liste braucht einen eigenen Wert. Lücken und Getter sind nicht erlaubt.',
  '!async': 'Verwende eine synchrone Funktion ohne async, await oder Promises.',
  '!type': 'Gib eine Zahl, einen Text, einen Wahrheitswert, null oder eine flache Liste dieser Werte zurück.',
}
const fail = (error: string, logs: string[] = []): JsRun => ({ error, logs })

// Bound the serialized size and recursion before entering QuickJS. Only read data
// properties. A custom toJSON or a getter must never be called by the worker.
function encodeInput(value: JsValue) {
  let text = ''
  function append(piece: string) {
    if (text.length + piece.length > jsLimits.input) throw Error()
    text += piece
  }
  function field(obj: object, key: string | number, depth: number) {
    const descriptor = Object.getOwnPropertyDescriptor(obj, key)
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) throw Error()
    encode(descriptor.value, depth + 1)
  }
  function encode(item: unknown, depth: number) {
    if (depth > 20) throw Error()
    if (item === null || typeof item === 'boolean' || Number.isFinite(item) ||
      typeof item === 'string' && item.length <= jsLimits.input) {
      append(JSON.stringify(item))
    } else if (Array.isArray(item)) {
      if (item.length > jsLimits.input / 2) throw Error()
      append('[')
      for (let i = 0; i < item.length; i++) {
        if (i) append(',')
        field(item, i, depth)
      }
      append(']')
    } else if (item && typeof item === 'object' &&
      [null, Object.prototype].includes(Object.getPrototypeOf(item))) {
      append('{')
      let first = true
      for (const key in item) {
        if (!Object.hasOwn(item, key)) continue
        if (key.length > jsLimits.input) throw Error()
        if (!first) append(',')
        first = false
        append(JSON.stringify(key) + ':')
        field(item, key, depth)
      }
      append('}')
    } else throw Error()
  }
  encode(value, 0)
  return text
}

// This fixed program runs entirely inside the guest, before any learner code.
// The worker keeps the returned function handle private. Captured intrinsics
// avoid calling user-defined formatters, getters, toJSON or replacement globals.
const helper = `(() => {
  const own = Object.hasOwn, descriptor = Object.getOwnPropertyDescriptor
  const proto = Object.getPrototypeOf, array = Array.isArray, finite = Number.isFinite
  const parse = JSON.parse, quote = JSON.stringify, string = String
  const cut = Function.call.bind(String.prototype.slice)
  const syntax = SyntaxError.prototype, promise = Promise.prototype
  const max = ${jsLimits.output}, width = ${lineLimit}
  const read = (object, key) => {
    const field = descriptor(object, key)
    return field && own(field, 'value') ? field.value : undefined
  }

  function preview(value, depth) {
    const type = typeof value
    if (type === 'string') return depth ? quote(cut(value, 0, width)) : cut(value, 0, width)
    if (value === null || type === 'boolean' || type === 'number' || type === 'undefined') return string(value)
    if (type !== 'object') return '[' + type + ']'
    if (depth >= 2) return '…'
    if (array(value)) {
      let text = '['
      for (let i = 0; i < value.length; i++) {
        if (i) text += ', '
        if (i >= 8 || text.length >= width) { text += '…'; break }
        text += own(value, i) ? preview(read(value, i), depth + 1) : '<Lücke>'
      }
      return cut(text + ']', 0, width)
    }
    let text = '{', count = 0
    for (const key in value) {
      if (!own(value, key)) continue
      if (count) text += ', '
      if (++count > 8 || text.length >= width) { text += '…'; break }
      text += quote(cut(key, 0, width)) + ': '
      text += preview(read(value, key), depth + 1)
    }
    return cut(text + '}', 0, width)
  }

  let logs = '', lines = 0
  globalThis.console = Object.freeze({
    log(...values) {
      if (lines >= ${logLimit}) return
      let line = ''
      for (let i = 0; i < values.length && line.length < width; i++) {
        if (i) line += ' '
        line += preview(values[i], 0)
      }
      logs += (lines++ ? ',' : '') + quote(cut(line, 0, width))
    }
  })

  function describe(error) {
    const object = error !== null && typeof error === 'object'
    const message = object ? read(error, 'message') : error
    const stack = object ? read(error, 'stack') : undefined
    return '[' + (object && proto(error) === syntax ? 'true' : 'false') + ',' +
      quote(typeof message === 'string' ? cut(message, 0, 180) : '') + ',' +
      quote(typeof stack === 'string' ? cut(stack, 0, 600) : '') + ']'
  }

  function scalar(value) {
    if (typeof value === 'number' && !finite(value)) return '!finite'
    if (typeof value === 'string' && value.length > max) return '!large'
    if (value === null || typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
      const text = quote(value)
      return text.length > max ? '!large' : text
    }
    return value && typeof value === 'object' && proto(value) === promise ? '!async' : '!type'
  }

  return (operation, value, input) => {
    if (operation === 'logs') return '[' + logs + ']'
    if (operation === 'error') return describe(value)
    const result = value(parse(input))
    if (result === undefined) return '!missing'
    if (!array(result)) return scalar(result)
    if (result.length > max / 2) return '!large'
    let text = '['
    for (let i = 0; i < result.length; i++) {
      const item = read(result, i)
      if (item === undefined) return '!array'
      const encoded = scalar(item)
      if (encoded[0] === '!') return encoded
      text += (i ? ',' : '') + encoded
      if (text.length >= max) return '!large'
    }
    return text + ']'
  }
})()`

const singleLine = (s: string) => s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
function diagnostic(text: string) {
  const [syntax, message, stack]: [boolean, string, string] = JSON.parse(text)
  const line = /Aufgabe\.js:(\d{1,5})\b/.exec(stack)?.[1]
  const title = syntax ? 'Syntaxfehler' : 'Fehler beim Ausführen'
  const detail = /out of memory|stack overflow/i.test(message) ? exhausted :
    singleLine(message).trim() || 'Die Funktion hat eine Ausnahme ausgelöst.'
  return title + (line ? ' in Zeile ' + line : '') + '. ' + detail
}

function runCase(module: QuickJSWASMModule, job: JsJob, input: JsValue): JsRun {
  let json: string
  try { json = encodeInput(input) }
  catch { return fail('Verwende gültige JSON-Daten mit höchstens ' + jsLimits.input + ' Zeichen und höchstens 20 Ebenen.') }

  let deadline = Infinity
  const expired = () => performance.now() >= deadline
  try {
    return Scope.withScope(scope => {
      const runtime = scope.manage(module.newRuntime({
        memoryLimitBytes: 8 * 1024 * 1024,
        maxStackSizeBytes: 256 * 1024,
        interruptHandler: expired,
      }))
      const vm = scope.manage(runtime.newContext({
        intrinsics: { ...DefaultIntrinsics, Proxy: false, Date: false, TypedArrays: false },
      }))
      const script = { type: 'global', strict: true } as const
      const setup = scope.manage(vm.evalCode(helper, 'Labor.js', script))
      if (setup.error) return fail(exhausted)
      const bridge = setup.value
      function call(operation: string, value: QuickJSHandle = vm.undefined) {
        const mode = scope.manage(vm.newString(operation))
        const data = operation === 'run' ? scope.manage(vm.newString(json)) : vm.undefined
        return scope.manage(vm.callFunction(bridge, vm.undefined, mode, value, data))
      }
      // Only helper-created, length-limited strings cross the VM boundary.
      // Never dump, coerce or unwrap a guest's returned or thrown object.
      function logs(): string[] {
        const result = call('logs')
        if (result.error) return []
        const lines: string[] = JSON.parse(vm.getString(result.value))
        return lines.slice(0, logLimit).map(line => singleLine(line).slice(0, lineLimit))
      }
      function failure(error: QuickJSHandle) {
        if (expired()) return fail(timeout)
        const result = call('error', error)
        return result.error ? fail(exhausted) : fail(diagnostic(vm.getString(result.value)), logs())
      }

      // A built-in of the same name is not an implementation of the task.
      const original = scope.manage(vm.getProp(vm.global, job.entry))
      deadline = performance.now() + 80
      const loaded = scope.manage(vm.evalCode(job.source, 'Aufgabe.js', script))
      if (loaded.error) return failure(loaded.error)
      const entry = scope.manage(vm.evalCode(job.entry, 'Aufruf.js', script))
      if (expired()) return fail(timeout)
      if (entry.error || vm.typeof(entry.value) !== 'function' || vm.sameValue(original, entry.value)) {
        return fail('Definiere eine Funktion mit dem Namen „' + job.entry + '“.', logs())
      }
      const result = call('run', entry.value)
      if (expired()) return fail(timeout)
      if (result.error) return failure(result.error)
      const output = vm.getString(result.value)
      const lines = logs()
      if (runtime.hasPendingJob()) return fail(errors['!async'], lines)
      if (Object.hasOwn(errors, output)) return fail(errors[output], lines)
      return { output, logs: lines }
    })
  } catch {
    return fail(expired() ? timeout : exhausted)
  }
}

export function runJs(module: QuickJSWASMModule, job: JsJob): JsRun[] {
  if (!Array.isArray(job?.inputs) || job.inputs.length > caseLimit) {
    return [fail('Pro Durchlauf sind höchstens ' + caseLimit + ' Testfälle möglich.')]
  }
  const invalid = (message: string) => job.inputs.map(() => fail(message))
  if (typeof job.source !== 'string' || job.source.length > jsLimits.source || !job.source.trim() || job.source.includes('\0')) {
    return invalid('Schreibe JavaScript mit höchstens ' + jsLimits.source + ' Zeichen.')
  }
  if (typeof job.entry !== 'string' || !/^[$_\p{ID_Start}][$\p{ID_Continue}]{0,63}$/u.test(job.entry)) {
    return invalid('Verwende einen einfachen Funktionsnamen mit höchstens 64 Zeichen.')
  }
  return job.inputs.map(input => runCase(module, job, input))
}
