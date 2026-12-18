import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { initialRecorder, SentenceRecorder, type RecorderMedia, type RecorderState } from '../src/recorderLogic'

class Mic {
  state = 'inactive'
  mimeType = 'audio/webm'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  onerror: (() => void) | null = null
  onstart: (() => void) | null = null
  start() { this.state = 'recording'; this.onstart?.() }
  stop() { this.state = 'inactive' }
  finish(text: string) {
    this.state = 'inactive'
    this.ondataavailable?.({ data: new Blob([text]) })
    this.onstop?.()
  }
}

class Player {
  src = ''
  playbackRate = 1
  onended: (() => void) | null = null
  onerror: (() => void) | null = null
  played: [string, number][] = []
  paused = false
  play() {
    this.played.push([this.src, this.playbackRate])
    return Promise.resolve()
  }
  pause() { this.paused = true }
  removeAttribute(name: string) { if (name === 'src') this.src = '' }
}

function setup(t: TestContext) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const updates: RecorderState[] = []
  const clips: Blob[] = []
  const revoked: string[] = []
  const mics: Mic[] = []
  const players: Player[] = []
  let releases = 0, requests = 0
  const stream = { getTracks: () => [{ stop() { releases++ } }] } as unknown as MediaStream
  const media: RecorderMedia = {
    request: async () => { requests++; return stream },
    capture: () => {
      const mic = new Mic()
      mics.push(mic)
      return mic as unknown as MediaRecorder
    },
    player: () => {
      const player = new Player()
      players.push(player)
      return player as unknown as HTMLAudioElement
    },
    url: blob => 'blob:take-' + clips.push(blob),
    revoke: url => { revoked.push(url) },
  }
  const controller = new SentenceRecorder(state => updates.push(state), media)
  t.after(() => controller.dispose())
  async function take(text = 'Hallo') {
    await controller.record()
    controller.stop()
    mics.at(-1)!.finish(text)
  }
  return {
    controller, take, mics, players, clips, revoked, updates, media, stream,
    state: () => updates.at(-1) ?? initialRecorder,
    releases: () => releases, requests: () => requests,
  }
}

test('permission is opt-in and a cancelled late grant closes the microphone without recording', async t => {
  const { controller, requests, releases, mics, state } = setup(t)
  assert.equal(requests(), 0)
  const pending = controller.record()
  assert.equal(state().phase, 'waiting')
  controller.stop()
  await pending
  assert.equal(releases(), 1)
  assert.equal(mics.length, 0)
  assert.deepEqual(state(), initialRecorder)
})

test('leaving during a permission request releases the late stream without updating the page', async t => {
  const { controller, updates, mics, releases } = setup(t)
  const pending = controller.record()
  controller.dispose()
  const count = updates.length
  await pending
  assert.equal(count, updates.length)
  assert.equal(releases(), 1)
  assert.equal(mics.length, 0)
})

test('denied or unavailable input yields actionable text and the controller can retry', async t => {
  const { controller, media, state, releases, stream } = setup(t)
  for (const [name, message] of [
    ['NotAllowedError', /Kein Mikrofonzugriff/],
    ['NotFoundError', /Kein Mikrofon gefunden/],
    ['NotSupportedError', /nicht verfügbar/],
  ] as const) {
    media.request = async () => { throw new DOMException('Permission issue', name) }
    await controller.record()
    assert.equal(state().phase, 'idle')
    assert.match(state().error, message)
  }
  media.request = async () => stream
  media.capture = () => { throw new Error('device busy') }
  await controller.record()
  assert.equal(releases(), 1)
  assert.match(state().error, /fehlgeschlagen/)
})

test('lesson timer waits for the microphone and the three-minute cap releases the track', async t => {
  const { media, releases, revoked } = setup(t)
  const mic = new Mic()
  mic.start = () => { mic.state = 'recording' }
  media.capture = () => mic as unknown as MediaRecorder
  const updates: RecorderState[] = []
  const controller = new SentenceRecorder(s => updates.push(s), media, 180_000)
  await controller.record()
  t.mock.timers.tick(500)
  assert.equal(updates.at(-1)?.phase,'waiting')
  mic.onstart!()
  t.mock.timers.tick(179_499)
  assert.equal(updates.at(-1)?.phase,'recording')
  t.mock.timers.tick(1)
  assert.equal(releases(),1)
  mic.finish('Ein längerer Beitrag')
  assert.equal(controller.recordingUrl,'blob:take-1')
  controller.dispose()
  assert.deepEqual(revoked,['blob:take-1'])
})

test('the 30-second limit closes the mic immediately and collects the last chunk asynchronously', async t => {
  const { controller, mics, clips, releases, state } = setup(t)
  await controller.record()
  mics[0].ondataavailable?.({ data: new Blob(['Guten ']) })
  t.mock.timers.tick(29_999)
  assert.equal(state().phase, 'recording')
  t.mock.timers.tick(1)
  assert.equal(state().phase, 'finishing')
  assert.equal(releases(), 1)
  controller.stop()
  mics[0].finish('Morgen')
  assert.equal(releases(), 1)
  assert.equal(state().phase, 'idle')
  assert.ok(state().hasTake)
  assert.equal(await clips[0].text(), 'Guten Morgen')
  assert.equal(clips[0].type, 'audio/webm')
})

test('an empty or failed retake preserves the previous recording, replacement and discard revoke it', async t => {
  const { controller, take, clips, revoked, state, mics } = setup(t)
  await take()
  await take('')
  assert.match(state().error, /leer/)
  assert.ok(state().hasTake)
  await controller.record()
  mics.at(-1)!.onerror?.()
  assert.match(state().error, /fehlgeschlagen/)
  assert.ok(state().hasTake)
  assert.equal(clips.length, 1)
  assert.deepEqual(revoked, [])
  await take('Neue Aufnahme')
  assert.deepEqual(revoked, ['blob:take-1'])
  controller.discard()
  controller.dispose()
  assert.deepEqual(revoked, ['blob:take-1', 'blob:take-2'])
  assert.deepEqual(state(), initialRecorder)
})

test('a stalled finalization releases controls and stale recording events cannot replace a new take', async t => {
  const { controller, mics, state, take, clips } = setup(t)
  await controller.record()
  const stale = mics[0].onstop!
  controller.stop()
  t.mock.timers.tick(4_000)
  assert.equal(state().phase, 'idle')
  assert.match(state().error, /fehlgeschlagen/)
  await take()
  stale()
  assert.equal(clips.length, 1)
  assert.ok(state().hasTake)
  assert.equal(state().error, '')
})

test('comparison waits for the model to end, then plays the local take once at natural speed', async t => {
  const { controller, take, players, state, requests, updates } = setup(t)
  await take()
  updates.length = 0
  controller.play('./line.mp3', 0.75)
  const player = players[0]
  assert.deepEqual(player.played, [['./line.mp3', 0.75]])
  controller.play()
  await controller.record()
  assert.equal(players.length, 1)
  assert.equal(requests(), 1)
  const ended = player.onended!
  ended()
  ended()
  assert.deepEqual(player.played, [['./line.mp3', 0.75], ['blob:take-1', 1]])
  player.onended!()
  assert.deepEqual(updates.map(s => s.phase), ['model', 'own', 'idle'])
  assert.equal(state().error, '')
  assert.ok(player.paused)
})

test('stopping a comparison cancels the second half even if an old ended event arrives', async t => {
  const { controller, take, players, state, revoked } = setup(t)
  await take()
  controller.play('./line.mp3', 0.9)
  const ended = players[0].onended!
  controller.stop()
  assert.ok(players[0].paused)
  controller.play()
  ended()
  assert.equal(players[0].played.length, 1)
  assert.deepEqual(players[1].played, [['blob:take-1', 1]])
  assert.equal(state().phase, 'own')
  controller.dispose()
  assert.ok(players[1].paused)
  assert.deepEqual(revoked, ['blob:take-1'])
})

test('unavailable model, rejected playback and stalled audio do not lose the take', async t => {
  const { controller, media, players, take, state } = setup(t)
  await take()
  controller.play('./missing.mp3')
  players[0].onerror!()
  assert.match(state().error, /Vorbild/)
  controller.play()
  t.mock.timers.tick(60_000)
  assert.equal(state().phase, 'idle')
  assert.ok(players[1].paused)
  const failed = new Player()
  failed.play = () => Promise.reject(new Error('blocked'))
  media.player = () => failed as unknown as HTMLAudioElement
  controller.play()
  await Promise.resolve()
  assert.equal(state().phase, 'idle')
  assert.match(state().error, /nicht abspielen/)
  assert.ok(state().hasTake)
})

test('leaving while recording stops the live stream and ignores late chunks', async t => {
  const { controller, clips, releases, mics, updates } = setup(t)
  await controller.record()
  const data = mics[0].ondataavailable!
  const stopped = mics[0].onstop!
  const count = updates.length
  controller.dispose()
  data({ data: new Blob(['verspätet']) })
  stopped()
  t.mock.timers.tick(31_000)
  assert.equal(releases(), 1)
  assert.equal(mics[0].state, 'inactive')
  assert.equal(updates.length, count)
  assert.equal(clips.length, 0)
})
