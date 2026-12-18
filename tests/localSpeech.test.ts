import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { LocalSpeech, pcmBase64, type SpeechIO, type SpeechState } from '../src/localSpeech'

function decoded(length = 4_000, channels = 1) {
  const data = Array.from({ length: channels }, () => new Float32Array(length))
  return { length, sampleRate: 16_000, numberOfChannels: channels, getChannelData: (i: number) => data[i] }
}

function pending<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}

class Mic {
  state = 'inactive'
  mimeType = 'audio/webm'
  onerror: (() => void) | null = null
  onstart: (() => void) | null = null
  onstop: (() => void) | null = null
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  start() { this.state = 'recording'; this.onstart?.() }
  stop() { this.state = 'inactive' }
  chunk(text: string) { this.ondataavailable?.({ data: new Blob([text]) }) }
  finish(text = 'Ton') {
    this.stop()
    this.chunk(text)
    this.onstop?.()
  }
}

function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const updates: SpeechState[] = []
  const devices: Mic[] = []
  const clips: string[] = []
  const calls: { url: string; init: RequestInit }[] = []
  let releases = 0
  let requests = 0
  const io: SpeechIO = {
    request: async () => {
      requests++
      return { getTracks: () => [{ stop: () => { releases++ } }] } as unknown as MediaStream
    },
    capture: () => {
      const mic = new Mic()
      devices.push(mic)
      return mic as unknown as MediaRecorder
    },
    decode: async data => {
      clips.push(new TextDecoder().decode(data))
      return decoded()
    },
    fetch: async (url, init) => {
      calls.push({ url, init })
      return Response.json({ text: '  Schön, dass du da bist!  ' })
    },
  }
  const voice = new LocalSpeech(state => updates.push(state), io)
  t.after(() => voice.dispose())
  const state = () => updates.at(-1)!
  const mic = () => devices.at(-1)!
  async function submit() {
    await voice.start()
    voice.stop()
    mic().finish()
    await setImmediate()
  }
  return { voice, io, updates, state, devices, mic, clips, calls, submit,
    requests: () => requests, releases: () => releases }
}

test('PCM encoding clips at the signed limits, rounds half-scale and writes low bytes first', () => {
  const audio = decoded()
  audio.getChannelData(0).set([0, 1, -1, 0.5, -0.5, 2, -2, 1 / 32768])
  const bytes = Buffer.from(pcmBase64(audio), 'base64')
  assert.equal(bytes.length, audio.length * 2)
  assert.deepEqual([...bytes.subarray(0, 16)], [
    0, 0, 255, 127, 0, 128, 0, 64, 0, 192, 255, 127, 0, 128, 1, 0,
  ])
})

test('stereo channels are averaged and base64 chunking preserves the entire 46-second buffer', () => {
  const audio = decoded(46 * 16_000, 2)
  audio.getChannelData(0).set([1, 1, 0])
  audio.getChannelData(1).set([-1, 0, -1])
  audio.getChannelData(1)[audio.length - 1] = 1
  const encoded = pcmBase64(audio)
  const pcm = Buffer.from(encoded, 'base64')
  assert.equal(pcm.toString('base64'), encoded)
  assert.equal(pcm.length, 2 * audio.length)
  assert.equal(pcm.readInt16LE(0), 0)
  assert.equal(pcm.readInt16LE(2), 16384)
  assert.equal(pcm.readInt16LE(4), -16384)
  assert.equal(pcm.readInt16LE(pcm.length - 2), 16384)
})

test('only decoded audio between a quarter second and 46 seconds at 16 kHz is accepted', () => {
  assert.throws(() => pcmBase64(decoded(3_999)), /zu kurz/)
  assert.throws(() => pcmBase64(decoded(46 * 16_000 + 1)), /zu lang/)
  assert.throws(() => pcmBase64({ ...decoded(), sampleRate: 48_000 }), /nicht lesen/)
  assert.throws(() => pcmBase64(decoded(4_000, 0)), /nicht lesen/)
})

test('browser adapter rejects non-local hosts before permission and decodes in a mono 16 kHz offline context', async t => {
  const stub = (key: string, value: unknown) => {
    const prior = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (prior) Object.defineProperty(globalThis, key, prior)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  const host = { hostname: 'example.invalid' }
  let requests = 0, releases = 0
  const contexts: number[][] = []
  const urls: string[] = []
  stub('location', host)
  stub('navigator', { mediaDevices: {
    getUserMedia: async () => {
      requests++
      return { getTracks: () => [{ stop: () => { releases++ } }] }
    },
  } })
  stub('MediaRecorder', class extends Mic {
    override stop() { super.stop(); queueMicrotask(() => { this.chunk('Hallo'); this.onstop?.() }) }
  })
  stub('OfflineAudioContext', class {
    constructor(...args: number[]) { contexts.push(args) }
    async decodeAudioData(data: ArrayBuffer) {
      assert.equal(new TextDecoder().decode(data), 'Hallo')
      return decoded()
    }
  })
  stub('fetch', async (url: string) => {
    urls.push(url)
    return Response.json({ text: 'Hallo' })
  })
  const updates: SpeechState[] = []
  const voice = new LocalSpeech(state => updates.push(state))
  t.after(() => voice.dispose())
  await voice.start()
  assert.equal(requests, 0)
  assert.equal(updates.at(-1)?.phase, 'idle')
  assert.ok(updates.at(-1)?.error)
  host.hostname = '127.0.0.1'
  await voice.start()
  voice.stop()
  assert.equal(requests, 1)
  assert.equal(releases, 1)
  await setImmediate()
  assert.deepEqual(contexts, [[1, 1, 16_000]])
  assert.deepEqual(urls, ['./api/transcribe'])
  assert.equal(updates.at(-1)?.transcript, 'Hallo')
})

test('only an explicit start requests permission, then stop releases the mic before local transcription', async t => {
  const { voice, updates, state, requests, releases, mic, calls, clips } = setup(t)
  assert.equal(requests(), 0)
  const starting = voice.start()
  assert.equal(state().phase, 'waiting')
  await voice.start()
  await starting
  await voice.start()
  assert.equal(requests(), 1)
  assert.equal(state().phase, 'recording')
  mic().chunk('Erster Teil ')
  voice.stop()
  voice.stop()
  assert.equal(state().phase, 'finishing')
  assert.equal(releases(), 1)
  assert.equal(calls.length, 0)
  mic().finish('zweiter Teil')
  assert.equal(state().phase, 'transcribing')
  voice.stop()
  await voice.start()
  await setImmediate()
  assert.deepEqual(clips, ['Erster Teil zweiter Teil'])
  assert.deepEqual(updates.map(s => s.phase), ['waiting', 'recording', 'finishing', 'transcribing', 'idle'])
  assert.ok(updates.slice(0, -1).every(s => s.transcript === undefined && !s.error))
  assert.deepEqual(state(), { phase: 'idle', error: '', transcript: 'Schön, dass du da bist!' })
  assert.equal(calls.length, 1)
  const [{ url, init }] = calls
  assert.equal(url, './api/transcribe')
  assert.equal(init.method, 'POST')
  assert.equal(init.redirect, 'error')
  assert.equal(init.mode, 'same-origin')
  assert.equal(init.cache, 'no-store')
  assert.equal(init.credentials, 'omit')
  assert.equal(new Headers(init.headers).get('X-Sprachwerk'), '1')
  assert.equal(new Headers(init.headers).get('Content-Type'), 'application/json')
  assert.deepEqual(JSON.parse(String(init.body)), { pcm: Buffer.alloc(8000).toString('base64') })
  assert.equal(releases(), 1)
})

test('the 45-second limit finalizes once, and a stalled recorder cannot hold the microphone', async t => {
  const { voice, state, releases, mic, calls } = setup(t)
  await voice.start()
  t.mock.timers.tick(44_999)
  assert.equal(state().phase, 'recording')
  t.mock.timers.tick(1)
  assert.equal(releases(), 1)
  assert.equal(state().phase, 'finishing')
  mic().finish()
  await setImmediate()
  assert.equal(calls.length, 1)
  await voice.start()
  voice.stop()
  assert.equal(releases(), 2)
  const stale = mic().onstop!
  t.mock.timers.tick(4_000)
  assert.equal(state().phase, 'idle')
  assert.ok(state().error && !state().transcript)
  stale()
  await setImmediate()
  assert.equal(calls.length, 1)
})

test('stop, cancel or disposal during the permission prompt closes a late grant without starting the mic', async t => {
  const { voice, releases, updates, devices, calls } = setup(t)
  for (const action of ['stop', 'cancel', 'dispose'] as const) {
    const starting = voice.start()
    const before = updates.length
    voice[action]()
    await starting
    assert.equal(updates.length, before + Number(action !== 'dispose'))
  }
  await voice.start()
  assert.equal(releases(), 3)
  assert.equal(devices.length, 0)
  assert.equal(calls.length, 0)
})

test('cancellation while recording or finishing never decodes or submits late audio', async t => {
  const { voice, mic, state, clips, calls, releases } = setup(t)
  for (const finishing of [false, true]) {
    await voice.start()
    const stopped = mic().onstop!
    const data = mic().ondataavailable!
    mic().chunk('Privat')
    if (finishing) voice.stop()
    voice.cancel()
    data({ data: new Blob(['Später']) })
    stopped()
    await setImmediate()
    assert.deepEqual(state(), { phase: 'idle', error: '' })
  }
  assert.equal(releases(), 2)
  assert.deepEqual(clips, [])
  assert.deepEqual(calls, [])
})

test('unrequested device stop, mic failures and denied permissions produce no transcript or post', async t => {
  const { voice, mic, io, submit, state, calls, releases } = setup(t)
  await voice.start()
  mic().finish()
  assert.match(state().error, /unterbrochen/)
  await voice.start()
  mic().onerror!()
  assert.match(state().error, /fehlgeschlagen/)
  await voice.start()
  voice.stop()
  mic().finish('')
  assert.match(state().error, /leer/)
  const request = io.request
  io.request = async () => { throw new DOMException('Denied', 'NotAllowedError') }
  await voice.start()
  assert.match(state().error, /Mikrofonzugriff/)
  assert.equal(releases(), 3)
  assert.equal(calls.length, 0)
  io.request = request
  await submit()
  assert.ok(state().transcript)
})

test('a late decode after cancellation cannot submit audio or replace a new session', async t => {
  const { voice, io, submit, state, calls } = setup(t)
  const audio = pending<ReturnType<typeof decoded>>()
  io.decode = () => audio.promise
  await submit()
  assert.equal(state().phase, 'transcribing')
  voice.cancel()
  await voice.start()
  audio.resolve(decoded())
  await setImmediate()
  assert.equal(state().phase, 'recording')
  assert.equal(calls.length, 0)
})

test('decoding errors and invalid audio never leave the browser', async t => {
  const { io, submit, state, calls } = setup(t)
  io.decode = async () => { throw new Error('Unsupported codec') }
  await submit()
  assert.match(state().error, /nicht lesen/)
  io.decode = async () => decoded(3_999)
  await submit()
  assert.match(state().error, /zu kurz/)
  assert.equal(calls.length, 0)
})

test('cancel and dispose abort outstanding requests and suppress stale recognition results', async t => {
  const { voice, io, submit, updates } = setup(t)
  for (const action of ['cancel', 'dispose'] as const) {
    const reply = pending<Response>()
    let signal: AbortSignal | undefined
    io.fetch = (_, init) => { signal = init.signal!; return reply.promise }
    await submit()
    assert.equal(signal?.aborted, false)
    const before = updates.length
    voice[action]()
    assert.equal(signal?.aborted, true)
    reply.resolve(Response.json({ text: 'Veraltet' }))
    await setImmediate()
    assert.equal(updates.length, before + Number(action === 'cancel'))
    assert.ok(!updates.some(s => s.transcript))
  }
})

test('an unresponsive recognizer times out and releases the controls', async t => {
  const { state, submit, io } = setup(t)
  let signal: AbortSignal | undefined
  io.fetch = (_, init) => { signal = init.signal!; return new Promise(() => {}) }
  await submit()
  t.mock.timers.tick(90_000)
  assert.equal(signal?.aborted, true)
  assert.equal(state().phase, 'idle')
  assert.match(state().error, /zu lange/)
})

test('local service statuses, silence and invalid responses produce safe German messages', async t => {
  const { io, submit, state } = setup(t)
  for (const [status, message] of [
    [422, /Keine Sprache/], [429, /beschäftigt/], [503, /nicht eingerichtet/],
    [504, /zu lange/], [500, /nicht erreichbar/],
  ] as const) {
    io.fetch = async () => new Response('Privater Fehler', { status })
    await submit()
    assert.match(state().error, message)
    assert.ok(!state().transcript && !state().error.includes('Privater Fehler'))
  }
  io.fetch = async () => Response.json({ text: '   ' })
  await submit()
  assert.match(state().error, /Keine Sprache/)
  io.fetch = async () => Response.json({ text: 10 })
  await submit()
  assert.match(state().error, /gültige Antwort/)
  io.fetch = async () => { throw new Error('Privater Fehler') }
  await submit()
  assert.match(state().error, /nicht erreichbar/)
})
