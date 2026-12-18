import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { RhythmPlayer, type RhythmState } from '../src/useRhythm'

const root = new URL('https://learner.example/German/#shadow/azure-01')
const take = 'blob:' + root.origin + '/ac01-f21b'
const model = './audio/azure-01-shadow-2.mp3'
const dialog = './audio/code-04-dialog-5.mp3'
const rate = 16_000

function audio(seconds = 2) {
  const data = new Float32Array(seconds * rate)
  data.fill(.2, rate / 4, data.length - rate / 4)
  return { length: data.length, sampleRate: rate, numberOfChannels: 1, duration: seconds, getChannelData: () => data }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: () => void
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail })
  return { promise, resolve, reject }
}

class Source {
  buffer?: ReturnType<typeof audio>
  onended?: () => void
  connected = false
  stopped = false
  starts: number[][] = []
  connect() { this.connected = true }
  disconnect() { this.connected = false }
  stop() { this.stopped = true }
  start(...args: number[]) { this.starts.push(args) }
}

function browser(t: TestContext) {
  const cleanup: (() => void)[] = []
  t.after(() => cleanup.reverse().forEach(fn => fn()))
  function stub(name: string, value: unknown) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    cleanup.push(() => {
      if (old) Object.defineProperty(globalThis, name, old)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const window = new EventTarget()
  const document = Object.assign(new EventTarget(), { hidden: false })
  const reads: { url: string; init: RequestInit }[] = []
  const decoders: number[][] = []
  const io = {
    read: async (url: string) => new Response(url === take ? 'own' : 'reference'),
    decode: async (side: string) => audio(side === 'own' ? 2 : 3),
    suspended: false,
    resume: async () => {},
  }
  class Context {
    state = io.suspended ? 'suspended' : 'running'
    source?: Source
    constructor() { contexts.push(this) }
    createBufferSource() { return this.source = new Source() }
    resume() { return io.resume() }
    async close() { this.state = 'closed' }
  }
  const contexts: Context[] = []
  stub('window', window)
  stub('document', document)
  stub('location', root)
  stub('fetch', (url: string, init: RequestInit) => {
    reads.push({url, init})
    return io.read(url)
  })
  stub('OfflineAudioContext', class {
    constructor(...args: number[]) { decoders.push(args) }
    decodeAudioData(data: ArrayBuffer) { return io.decode(new TextDecoder().decode(data)) }
  })
  stub('AudioContext', Context)
  const events: RhythmState[] = []
  const open = (url = take, reference?: string) => {
    const player = new RhythmPlayer(view => events.push(view), url, reference)
    player.setActive(true)
    cleanup.push(() => player.dispose())
    return player
  }
  return { open, io, reads, contexts, events, last: () => events.at(-1)!, decoders, window, document, stub }
}

test('only a same-origin take and the two known clip formats can be read, using no uploads or redirects', async t => {
  const { open, reads, last, contexts, decoders } = browser(t)
  for (const bad of [root.origin + '/take', 'blob:null/abc', 'blob:' + root.origin + '.invalid/abc',
    take + '?query', take + '/more', 'data:audio/webm,abc']) {
    const player = open(bad, model)
    await setImmediate()
    assert.match(last().error, /Aufnahme/)
    player.dispose()
  }
  assert.equal(reads.length, 0)
  for (const path of [model, dialog]) {
    const player = open(take, path)
    await setImmediate()
    assert.equal(last().error, '')
    assert.equal(last().own?.duration, 2)
    assert.equal(last().reference?.duration, 3)
    assert.equal(last().own?.start, .25)
    assert.equal(last().own?.end, 1.75)
    player.dispose()
  }
  assert.deepEqual(reads.map(r => r.url), [take, new URL(model, root).href, take, new URL(dialog, root).href])
  for (const {url, init} of reads) {
    assert.equal(init.method, 'GET')
    assert.equal(init.mode, 'same-origin')
    assert.equal(init.credentials, 'omit')
    assert.equal(init.redirect, 'error')
    assert.equal(init.referrerPolicy, 'no-referrer')
    if (url === take) assert.equal(init.cache, 'no-store')
    assert.equal(init.body, undefined)
  }
  assert.deepEqual(decoders, Array(4).fill([1, 1, rate]))
  assert.equal(contexts.length, 0)
})

test('optional or unavailable references never prevent local analysis or playback', async t => {
  const { open, reads, io, last, contexts } = browser(t)
  for (const path of [undefined, '../audio/test.mp3', './audio/../../api/tutor',
    './audio/alltag-01-dialog-6.mp3', 'https://other.invalid/audio/azure-01-shadow-2.mp3', model + '?x']) {
    const player = open(take, path)
    await setImmediate()
    assert.equal(last().own?.duration, 2)
    assert.equal(last().reference, undefined)
    assert.equal(!!last().error, !!path)
    player.dispose()
  }
  assert.ok(reads.every(r => r.url === take))
  const offline = deferred<Response>()
  io.read = async url => url === take ? new Response('own') : offline.promise
  const player = open(take, model)
  await setImmediate()
  player.play('own')
  assert.deepEqual(contexts[0].source?.starts, [[0, 0, 2]])
  offline.resolve(new Response(null, {status: 404}))
  await setImmediate()
  assert.equal(last().playing, 'own')
  assert.match(last().error, /Vorbild/)
  player.stop()
  assert.equal(last().own?.duration, 2)
  assert.match(last().error, /Vorbild/)
})

test('revealing and hiding a dialogue example preserves the local buffer and its exact timing object', async t => {
  const { open, reads, contexts, events, last, decoders } = browser(t)
  const player = open()
  await setImmediate()
  const own = last().own
  assert.ok(own)
  const before = events.length
  player.play('own', .3, .7)
  const buffer = contexts[0].source?.buffer
  player.setModel(dialog)
  assert.equal(contexts[0].state, 'closed')
  await setImmediate()
  assert.equal(last().reference?.duration, 3)
  player.setModel(dialog)
  player.play('reference')
  const stale = contexts[1].source!.onended!
  player.setModel()
  assert.equal(last().reference, undefined)
  assert.equal(last().playing, undefined)
  assert.equal(contexts[1].state, 'closed')
  player.play('reference')
  assert.equal(contexts.length, 2)
  player.play('own')
  stale()
  assert.equal(last().playing, 'own')
  assert.equal(contexts[2].source?.buffer, buffer)
  assert.ok(events.slice(before).every(view => view.own === own))
  assert.deepEqual(reads.map(r => r.url), [take, new URL(dialog, root).href])
  assert.equal(decoders.length, 2)
})

test('model changes during local decoding request only the latest allowed reference', async t => {
  const { open, io, reads, last } = browser(t)
  const pending = deferred<ReturnType<typeof audio>>()
  io.decode = async side => side === 'own' ? pending.promise : audio(3)
  const player = open(take, model)
  await setImmediate()
  player.setModel()
  player.setModel(dialog)
  assert.equal(reads[0].init.signal?.aborted, false)
  assert.equal(reads.length, 1)
  pending.resolve(audio(2))
  await setImmediate()
  assert.deepEqual(reads.map(r => r.url), [take, new URL(dialog, root).href])
  assert.equal(last().own?.duration, 2)
  assert.equal(last().reference?.duration, 3)
})

test('a late hidden example cannot reappear or replace a new model, and a failed model can be retried', async t => {
  const { open, io, reads, last, events } = browser(t)
  const player = open()
  await setImmediate()
  const own = last().own
  const pending = deferred<ReturnType<typeof audio>>()
  io.decode = () => pending.promise
  player.setModel(dialog)
  await setImmediate()
  player.setModel()
  assert.equal(reads[1].init.signal?.aborted, true)
  io.decode = async () => audio(4)
  player.setModel(model)
  await setImmediate()
  assert.equal(last().reference?.duration, 4)
  const count = events.length
  pending.resolve(audio(3))
  await setImmediate()
  assert.equal(events.length, count)
  assert.equal(last().reference?.duration, 4)
  io.decode = async () => { throw Error('offline') }
  player.setModel(dialog)
  assert.equal(last().reference, undefined)
  await setImmediate()
  assert.match(last().error, /Vorbild/)
  player.setModel()
  assert.equal(last().error, '')
  io.decode = async () => audio(3)
  player.setModel(dialog)
  await setImmediate()
  assert.equal(last().reference?.duration, 3)
  assert.equal(last().own, own)
  assert.equal(reads.filter(r => r.url === take).length, 1)
})

test('segment boundaries are absolute seconds and late end events cannot stop the replacement', async t => {
  const { open, contexts, last } = browser(t)
  const player = open(take, model)
  await setImmediate()
  for (const [from, to] of [[2, 1], [1, 1], [3, 5], [NaN, 1], [0, Infinity], [-4, -1]]) {
    player.play('own', from, to)
  }
  assert.equal(contexts.length, 0)
  player.play('own', .125, 1.625)
  const first = contexts[0].source!
  const ended = first.onended!
  assert.deepEqual(first.starts, [[0, .125, 1.5]])
  assert.equal(first.buffer?.duration, 2)
  player.play('reference', -.25, 4)
  assert.equal(first.stopped, true)
  assert.equal(first.connected, false)
  assert.equal(contexts[0].state, 'closed')
  ended()
  const next = contexts[1].source!
  assert.deepEqual(next.starts, [[0, 0, 3]])
  assert.equal(next.buffer?.duration, 3)
  assert.equal(last().playing, 'reference')
  next.onended!()
  assert.equal(last().playing, undefined)
  assert.equal(contexts[1].state, 'closed')
})

test('late resumes and errors stay isolated across stop, replacement and cancellation', async t => {
  const { io, open, contexts, last } = browser(t)
  const player = open()
  await setImmediate()
  io.suspended = true
  const first = deferred<void>()
  io.resume = () => first.promise
  player.play('own')
  player.stop()
  first.resolve()
  await setImmediate()
  assert.equal(contexts[0].source, undefined)
  assert.equal(contexts[0].state, 'closed')
  const second = deferred<void>()
  io.resume = () => second.promise
  player.play('own')
  io.suspended = false
  player.play('own', .75)
  second.reject()
  await setImmediate()
  assert.equal(last().playing, 'own')
  assert.equal(last().error, '')
  assert.deepEqual(contexts[2].source?.starts, [[0, .75, 1.25]])
  io.suspended = true
  io.resume = async () => { throw Error('blocked') }
  player.play('own')
  await setImmediate()
  assert.match(last().error, /abspielen/)
  assert.equal(last().playing, undefined)
  assert.equal(contexts[3].state, 'closed')
})

test('inactive comparisons, hidden tabs and page exits release audio without automatic resume', async t => {
  const { open, contexts, last, document, window } = browser(t)
  const player = open()
  await setImmediate()
  player.play('own')
  player.setActive(false)
  player.play('own')
  assert.equal(contexts.length, 1)
  assert.equal(contexts[0].state, 'closed')
  player.setActive(true)
  assert.equal(last().playing, undefined)
  player.play('own')
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  player.play('own')
  assert.equal(contexts.length, 2)
  assert.equal(contexts[1].source?.stopped, true)
  document.hidden = false
  player.play('own')
  window.dispatchEvent(new Event('pagehide'))
  player.play('own')
  assert.equal(contexts.length, 3)
  assert.equal(contexts[2].state, 'closed')
  assert.deepEqual(last(), {error: ''})
})

test('discard aborts the old decoder, which may neither publish its result nor fetch a model', async t => {
  const { open, io, reads, last, events } = browser(t)
  const pending = deferred<ReturnType<typeof audio>>()
  io.decode = () => pending.promise
  const previous = open(take, model)
  await setImmediate()
  previous.dispose()
  assert.equal(reads[0].init.signal?.aborted, true)
  io.decode = async () => audio(1)
  open()
  await setImmediate()
  const n = events.length
  pending.resolve(audio(4))
  await setImmediate()
  assert.equal(last().own?.duration, 1)
  assert.equal(events.length, n)
  assert.deepEqual(reads.map(r => r.url), [take, take])
})

test('a stuck reference times out without losing the usable take', async t => {
  t.mock.timers.enable({apis: ['setTimeout']})
  const { open, io, reads, last, contexts } = browser(t)
  const pending = deferred<ReturnType<typeof audio>>()
  io.decode = async side => side === 'own' ? audio() : pending.promise
  const player = open(take, model)
  await setImmediate()
  assert.ok(last().own)
  t.mock.timers.tick(15_000)
  await setImmediate()
  assert.equal(reads[1].init.signal?.aborted, true)
  assert.match(last().error, /Vorbild/)
  pending.resolve(audio())
  await setImmediate()
  assert.equal(last().reference, undefined)
  player.play('own')
  t.mock.timers.tick(5000)
  assert.equal(contexts[0].state, 'closed')
  assert.equal(last().playing, undefined)
})

test('unsupported decoders and invalid capture lengths fail safely', async t => {
  const { open, io, reads, last, stub } = browser(t)
  io.decode = async () => audio(33)
  open(take, model)
  await setImmediate()
  assert.match(last().error, /Aufnahme/)
  assert.equal(last().own, undefined)
  stub('OfflineAudioContext', undefined)
  open(take, model)
  await setImmediate()
  assert.match(last().error, /Browser/)
  assert.equal(reads.length, 1)
})
