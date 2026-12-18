import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { transcribeTake } from '../src/talkSpeech'

const rate = 16_000
const origin = 'http://127.0.0.1:5178'
const url = 'blob:' + origin + '/eigene-aufnahme'

function audio(length = rate, numberOfChannels = 1) {
  const channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  return { length, numberOfChannels, sampleRate: rate, getChannelData: (i: number) => channels[i] }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

function browser(t: TestContext) {
  function stub(name: string, value: unknown) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const location = new URL(origin)
  const contexts: number[][] = []
  const calls: { url: string; init: RequestInit }[] = []
  const progress: number[][] = []
  const posts: RequestInit[] = []
  const controller = new AbortController()
  t.after(() => controller.abort())
  const io = {
    read: async () => new Response('Aufnahme'),
    decode: async () => audio(),
    post: async (part: number) => Response.json({ text: ' Teil ' + part + '. ' }),
  }
  stub('location', location)
  stub('OfflineAudioContext', class {
    constructor(...args: number[]) { contexts.push(args) }
    decodeAudioData(data: ArrayBuffer) {
      assert.equal(new TextDecoder().decode(data), 'Aufnahme')
      return io.decode()
    }
  })
  stub('fetch', async (target: string, init: RequestInit) => {
    calls.push({ url: target, init })
    if (target === url) return io.read()
    assert.equal(target, './api/transcribe')
    posts.push(init)
    return io.post(posts.length)
  })
  const start = (source = url) => transcribeTake(source, controller.signal, (n, total) => progress.push([n, total]))
  return { location, calls, posts, progress, contexts, io, controller, start }
}

function samples(init: RequestInit) {
  const body = JSON.parse(String(init.body))
  assert.deepEqual(Object.keys(body), ['pcm'])
  return Buffer.from(body.pcm, 'base64')
}

test('only an explicit local same-origin object URL reaches fetch, with no external fallback', async t => {
  const { location, calls, controller, start } = browser(t)
  assert.deepEqual(calls, [])
  for (const source of ['', origin + '/take', 'blob:null/record', 'data:audio/webm,abc',
    'blob:http://127.0.0.1:5179/audio', 'blob:http://127.0.0.1:5178@example.invalid/audio',
    'blob:https://127.0.0.1:5178/audio', 'blob:http://localhost:5178/audio']) {
    await assert.rejects(start(source), /127\.0\.0\.1/)
  }
  location.hostname = 'example.invalid'
  await assert.rejects(start('blob:' + location.origin + '/record'), /127\.0\.0\.1/)
  location.hostname = '127.0.0.1'
  controller.abort()
  await assert.rejects(start(), { name: 'AbortError' })
  assert.deepEqual(calls, [])
})

test('a one-second take is decoded offline and posted as raw mono PCM to the guarded endpoint only', async t => {
  const { contexts, calls, posts, progress, start } = browser(t)
  assert.equal(await start(), 'Teil 1.')
  assert.deepEqual(contexts, [[1, 1, rate]])
  assert.deepEqual(progress, [[1, 1]])
  assert.deepEqual(calls.map(c => c.url), [url, './api/transcribe'])
  for (const { init } of calls) {
    assert.equal(init.mode, 'same-origin')
    assert.equal(init.redirect, 'error')
    assert.equal(init.credentials, 'omit')
    assert.equal(init.cache, 'no-store')
    assert.ok(init.signal)
  }
  assert.equal(posts[0].method, 'POST')
  const headers = new Headers(posts[0].headers)
  assert.equal(headers.get('X-Sprachwerk'), '1')
  assert.equal(headers.get('Content-Type'), 'application/json')
  assert.equal(samples(posts[0]).length, 2 * rate)
})

test('a full three-minute stereo take splits at quiet gaps and preserves every PCM sample, including encoder padding', async t => {
  const { io, posts, progress, start } = browser(t)
  const take = audio(180 * rate + 73, 2)
  take.getChannelData(0).fill(0.5)
  take.getChannelData(1).fill(0.25)
  const expected = Buffer.alloc(take.length * 2, Buffer.from([0, 0x30]))
  for (const second of [33, 69, 106, 144]) {
    const left = second * rate - 1920
    const right = second * rate + 1920
    for (const channel of [0, 1]) take.getChannelData(channel).fill(0, left, right)
    expected.fill(0, 2 * left, 2 * right)
  }
  for (const channel of [0, 1]) take.getChannelData(channel)[take.length - 1] = -1
  expected.writeInt16LE(-32768, expected.length - 2)
  io.decode = async () => take
  assert.equal(await start(), 'Teil 1. Teil 2. Teil 3. Teil 4. Teil 5.')
  assert.deepEqual(progress, [1, 2, 3, 4, 5].map(part => [part, 5]))
  const chunks = posts.map(samples)
  assert.deepEqual(chunks.map(chunk => chunk.length / 2), [33 * rate, 36 * rate, 37 * rate, 38 * rate, 36 * rate + 73])
  assert.ok(Buffer.concat(chunks).equals(expected))
})

test('chunks are sequential and an explicit silence response leaves neighbouring speech intact', async t => {
  const { io, progress, posts, start } = browser(t)
  const first = deferred<Response>()
  io.decode = async () => audio(rate * 100)
  io.post = async n => n === 1 ? first.promise : n === 2 ? new Response(null, { status: 422 }) : Response.json({ text: 'Ende.' })
  const pending = start()
  await setImmediate()
  assert.equal(posts.length, 1)
  assert.deepEqual(progress, [[1, 3]])
  first.resolve(Response.json({ text: ' Anfang. ' }))
  assert.equal(await pending, 'Anfang. Ende.')
  assert.deepEqual(progress, [[1, 3], [2, 3], [3, 3]])
  io.decode = async () => audio(44 * rate + 1)
  io.post = async () => new Response(null, { status: 422 })
  await assert.rejects(start(), /Keine Sprache/)
  assert.deepEqual(posts.slice(3).map(post => samples(post).length / 2), [30 * rate, 14 * rate + 1])
})

test('bad second chunks reject the whole transcript, without exposing raw errors or sending further audio', async t => {
  const { io, posts, start } = browser(t)
  io.decode = async () => audio(92 * rate)
  for (const bad of [() => new Response('Privat', { status: 503 }), () => Response.json({ text: '  ' }),
    () => Response.json({ text: 17 }), () => Response.json({ text: 'x'.repeat(3001) }),
    () => new Response('Privat'), () => { throw Error('Privat') }]) {
    posts.length = 0
    io.post = async n => n === 1 ? Response.json({ text: 'Erster Teil' }) : bad()
    await assert.rejects(start(), (error: Error) => {
      assert.doesNotMatch(error.message, /Privat|Erster Teil/)
      assert.match(error.message, /Sprach|Abschnitt/)
      return true
    })
    assert.equal(posts.length, 2)
  }
})

test('unreadable, undersized, overlong and corrupt recordings never reach recognition', async t => {
  const { io, posts, start } = browser(t)
  io.decode = async () => { throw Error('Privat') }
  await assert.rejects(start(), /nicht lesen/)
  io.decode = async () => audio(rate - 1)
  await assert.rejects(start(), /zu kurz/)
  io.decode = async () => audio(181 * rate + 1)
  await assert.rejects(start(), /zu lang/)
  io.decode = async () => ({ ...audio(), sampleRate: 48000 })
  await assert.rejects(start(), /nicht lesen/)
  const corrupt = audio(70 * rate)
  corrupt.getChannelData(0)[corrupt.length - 1] = NaN
  io.decode = async () => corrupt
  await assert.rejects(start(), /nicht lesen/)
  io.read = async () => { throw Error('Privat') }
  await assert.rejects(start(), /nicht lesen/)
  assert.equal(posts.length, 0)
})

test('aborting a stalled decoder rejects immediately and a late completion never posts', async t => {
  const { io, start, controller, posts } = browser(t)
  const ready = deferred<ReturnType<typeof audio>>()
  io.decode = () => ready.promise
  const pending = start()
  await setImmediate()
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  ready.resolve(audio())
  await setImmediate()
  assert.equal(posts.length, 0)
})

test('aborting recognition interrupts the current request and prevents future posts even after a late response', async t => {
  const { io, start, controller, posts } = browser(t)
  const ready = deferred<Response>()
  io.decode = async () => audio(80 * rate)
  io.post = () => ready.promise
  const pending = start()
  await setImmediate()
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(posts[0].signal?.aborted, true)
  ready.resolve(Response.json({ text: 'Zu spät' }))
  await setImmediate()
  assert.equal(posts.length, 1)
})

test('a stuck local recognizer and a series of slow replies have separate time limits', async t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  const { io, start, posts } = browser(t)
  io.post = () => new Promise(() => {})
  const stuck = start()
  await setImmediate()
  t.mock.timers.tick(90_000)
  await assert.rejects(stuck, /zu lange/)
  assert.equal(posts[0].signal?.aborted, true)
  posts.length = 0
  io.decode = async () => audio(180 * rate)
  io.post = () => new Promise(done => setTimeout(() => done(Response.json({ text: 'Abschnitt' })), 81_000))
  const slow = start()
  for (const step of [81_000, 81_000, 78_000]) {
    await setImmediate()
    t.mock.timers.tick(step)
  }
  await assert.rejects(slow, /zu lange/)
  assert.equal(posts.length, 3)
})
