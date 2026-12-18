import assert from 'node:assert/strict'
import {createHash, webcrypto} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'

const source = readFileSync(new URL('../scripts/worker.js', import.meta.url), 'utf8')
const scope = 'https://example.test/German/'
const names = ['audio/one.mp3', 'audio/two.mp3', 'audio/three.mp3']
const body = (name: string) => 'ID3' + name.repeat(64)
const audio = Object.fromEntries(names.map(name => [name, createHash('sha256').update(body(name)).digest('hex').slice(0, 16)]))
const ids = names.map(name => scope + name + '?rev=' + audio[name])
const [first, second, third] = ids
type Playback = {request: Request; respondWith: (response: Promise<Response>) => void}
type Message = {
  data: string
  ports: {postMessage: (value: unknown) => void}[]
  waitUntil: (work: Promise<void>) => void
}

function worker(urls: string[], fail?: 'open' | 'keys' | 'http' | 'invalid' | 'put') {
  let receive!: (event: Message) => void
  let playback!: (event: Playback) => void
  const opened: string[] = []
  const requests: string[] = []
  const signals: (AbortSignal | undefined | null)[] = []
  const direct: Request[] = []
  const response = (url: string) => new Response(body(names[ids.indexOf(url)]), {headers: {'Content-Type': 'audio/mpeg'}})
  const cache = {
    keys: async () => {
      if (fail === 'keys') throw Error('unreadable')
      return urls.map(url => ({url}))
    },
    match: async (url: string) => urls.includes(url) ? response(url) : undefined,
    put: async (url: string, value: Response) => {
      if (fail === 'put') throw Error('quota')
      await value.arrayBuffer()
      urls.push(url)
    },
  }
  runInNewContext(source, {
    URL, Request, Response, AbortSignal, crypto: webcrypto, audio, assets: [], version: 'test',
    self: {
      registration: {scope},
      addEventListener(type: string, handler: typeof receive & typeof playback) {
        if (type === 'message') receive = handler
        if (type === 'fetch') playback = handler
      },
    },
    caches: {open: async (name: string) => {
      opened.push(name)
      if (fail === 'open') throw Error('denied')
      return cache
    }},
    fetch: async (url: string | Request, options?: RequestInit) => {
      if (typeof url !== 'string') {
        direct.push(url)
        return new Response('direct')
      }
      requests.push(url)
      signals.push(options?.signal)
      if (fail === 'http' && url === third) return new Response('unavailable', {status: 503})
      if (fail === 'invalid' && url === second) return response(first)
      return response(url)
    },
  })
  async function send(data: string, withPort = true) {
    const replies: unknown[] = []
    let task: Promise<void> | undefined
    const port = {postMessage(value: unknown) { replies.push(structuredClone(value)) }}
    receive({data, ports: withPort ? [port] : [], waitUntil: work => { task = work }})
    await task
    return replies
  }
  function play(request: Request) {
    let task: Promise<Response> | undefined
    playback({request, respondWith: response => { task = response }})
    assert.ok(task)
    return task
  }
  return {send, opened, requests, signals, direct, play}
}

test('status counts each current scoped audio revision once without fetching or changing the cache', async () => {
  const urls = [first, first, scope + 'audio/two.mp3', second + '&extra=x', second.replace(audio[names[1]], 'old'),
    third.replace('German/', 'Other/'), scope + 'audio/obsolete.mp3?rev=333']
  const before = urls.slice()
  const w = worker(urls)
  assert.deepEqual(await w.send('status'), [{done: 1, total: 3, failed: 0}])
  assert.deepEqual(w.opened, ['sprachwerk:' + scope + ':audio'])
  assert.deepEqual(urls, before)
  urls.push(second, third)
  assert.deepEqual(await w.send('status'), [{done: 3, total: 3, failed: 0}])
  assert.deepEqual(w.requests, [])
})

test('status reports an empty cache or an explicit failure, and ignores requests without a port', async () => {
  const w = worker([])
  assert.deepEqual(await w.send('status', false), [])
  assert.deepEqual(await w.send('unknown'), [])
  assert.deepEqual(w.opened, [])
  assert.deepEqual(await w.send('status'), [{done: 0, total: 3, failed: 0}])
  assert.deepEqual(w.requests, [])
  for (const fail of ['open', 'keys'] as const) {
    const broken = worker([first], fail)
    assert.deepEqual(await broken.send('status'), [{error: true}])
    assert.deepEqual(broken.requests, [])
  }
})

test('download reports every attempt and status counts only verified cache entries afterward', async () => {
  const w = worker([first], 'http')
  const progress = await w.send('download')
  assert.equal(progress.length, 3)
  assert.deepEqual(progress.at(-1), {done: 3, total: 3, failed: 1})
  assert.deepEqual(await w.send('status'), [{done: 2, total: 3, failed: 0}])
  assert.deepEqual(w.requests.sort(), [second, third].sort())
  assert.ok(w.signals.every(signal => signal instanceof AbortSignal))
})

test('a different clip returned with HTTP 200 is not cached under the requested revision', async () => {
  const urls = [first, third]
  const w = worker(urls, 'invalid')
  assert.deepEqual((await w.send('download')).at(-1), {done: 3, total: 3, failed: 1})
  assert.deepEqual(urls, [first, third])
  assert.deepEqual(await w.send('status'), [{done: 2, total: 3, failed: 0}])
  assert.deepEqual(w.requests, [second])
})

test('concurrent download callers share fetches and both receive the final result', async () => {
  const w = worker([])
  const results = await Promise.all([w.send('download'), w.send('download'), w.send('status')])
  assert.deepEqual(results[2][0], {running: true})
  for (const result of results) assert.deepEqual(result.at(-1), {done: 3, total: 3, failed: 0})
  assert.deepEqual(w.requests.sort(), ids.slice().sort())
  assert.deepEqual(await w.send('status'), [{done: 3, total: 3, failed: 0}])
})

test('a failed audio cache falls back to the original playback request with its range intact', async () => {
  for (const fail of ['open', 'put'] as const) {
    const w = worker([], fail)
    const request = new Request(scope + names[0], {headers: {Range: 'bytes=5-12'}})
    const response = await w.play(request)
    assert.equal(await response.text(), 'direct')
    assert.equal(w.direct.length, 1)
    assert.equal(w.direct[0], request)
    assert.equal(w.direct[0].headers.get('Range'), 'bytes=5-12')
  }
})
