import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { analyzeTiming, type Timing } from './rhythm'

type Side = 'own' | 'reference'
export type RhythmState = { own?: Timing; reference?: Timing; playing?: Side; error: string }
type Props = { model?: string; take: string; active: boolean }
type Playback = {
  side: Side
  context: AudioContext
  source?: AudioBufferSourceNode
  timer?: ReturnType<typeof setTimeout>
}

const sampleRate = 16_000
const unavailable = 'Das Vorbild ist gerade nicht verfügbar. Du kannst deine Aufnahme trotzdem untersuchen.'
const playbackError = 'Dieser Ausschnitt lässt sich gerade nicht abspielen. Versuche es erneut oder höre die ganze Aufnahme oben an.'

function sourceUrl(side: Side, url: string) {
  const { origin, href } = location
  if (side === 'own') {
    const prefix = 'blob:' + origin + '/'
    if (origin !== 'null' && url.startsWith(prefix) && /^[a-zA-Z0-9-]+$/.test(url.slice(prefix.length)) &&
      new URL(url).origin === origin) return url
  } else if (/^\.\/audio\/(?:alltag|code|azure)-\d{2}-(?:shadow-[0-2]|dialog-[0-5])\.mp3$/.test(url)) {
    // Resolve against the page, never a document base or a caller-supplied host.
    const clip = new URL(url, href)
    if (clip.origin === origin && ['http:', 'https:'].includes(clip.protocol)) return clip.href
  }
  throw Error('source')
}

async function decode(side: Side, url: string, signal: AbortSignal) {
  const response = await fetch(sourceUrl(side, url), {
    method: 'GET', signal, mode: 'same-origin', credentials: 'omit', redirect: 'error',
    referrerPolicy: 'no-referrer', cache: side === 'own' ? 'no-store' : 'default',
  })
  if (!response.ok) throw Error('audio')
  const data = await response.arrayBuffer()
  signal.throwIfAborted()
  return new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(data)
}

// Each mounted comparison owns just this pair of buffers. The recorder owns
// the object URL, including revocation if a new take replaces it.
export class RhythmPlayer {
  private loading?: AbortController
  private model?: string
  private buffers: Partial<Record<Side, AudioBuffer>> = {}
  private timing: Partial<Record<Side, Timing>> = {}
  private active = false
  private closed = false
  private notice = ''
  private playback?: Playback

  constructor(private readonly show: (display: RhythmState) => void, take: string, model?: string) {
    document.addEventListener('visibilitychange', this.visibility)
    window.addEventListener('pagehide', this.leave)
    this.show({error: ''})
    this.model = model
    if (take) void this.prepare('own', take)
  }

  private render(error = this.notice) {
    if (!this.closed) this.show({...this.timing, playing: this.playback?.side, error})
  }

  private cancelLoad() {
    const request = this.loading
    this.loading = undefined
    request?.abort()
  }

  // Dialogues reveal and hide the example without replacing the learner's take.
  // While the take is decoding, remember only the most recent model request.
  setModel(model?: string) {
    if (this.closed || model === this.model) return
    this.model = model
    if (!this.buffers.own) return
    this.cancelLoad()
    delete this.buffers.reference
    delete this.timing.reference
    this.notice = ''
    if (this.playback) this.stop()
    else this.render()
    if (model) void this.prepare('reference', model)
  }

  private async prepare(side: Side, url: string) {
    if (typeof OfflineAudioContext === 'undefined') {
      this.render('Dein Browser unterstützt den Pausenvergleich nicht. Du kannst deine Aufnahme oben anhören.')
      return
    }
    const request = this.loading = new AbortController()
    const {signal} = request
    const timer = setTimeout(() => request.abort(), 15_000)
    let abort!: () => void
    const stopped = new Promise<never>((_, reject) => {
      abort = () => reject(signal.reason)
      signal.addEventListener('abort', abort, {once: true})
    })
    try {
      // The decoder itself can finish after a take or model has been discarded.
      const audio = await Promise.race([decode(side, url, signal), stopped])
      signal.throwIfAborted()
      if (audio.sampleRate !== sampleRate || !audio.numberOfChannels || !audio.length ||
        audio.length > 32 * sampleRate) throw Error('duration')
      this.timing[side] = analyzeTiming(audio)
      this.buffers[side] = audio
    } catch {
      if (this.loading !== request) return
      this.notice = side === 'own' ? 'Die Aufnahme lässt sich nicht auswerten. Nimm den Satz bitte erneut auf.' : unavailable
    } finally {
      if (this.loading === request) this.loading = undefined
      signal.removeEventListener('abort', abort)
      clearTimeout(timer)
    }
    this.render()
    // The local take is usable without waiting for a slow or offline reference.
    if (side === 'own' && this.buffers.own && this.model) void this.prepare('reference', this.model)
  }

  private visibility = () => { if (document.hidden) this.stop() }
  private leave = () => {
    this.dispose()
    this.show({error: ''})
  }

  setActive(value: boolean) {
    this.active = value
    if (!value) this.stop()
  }

  private release(run: Playback, error?: string) {
    if (this.playback !== run) return
    this.playback = undefined
    clearTimeout(run.timer)
    if (run.source) {
      run.source.onended = null
      try { run.source.stop() } catch { /* start() may have failed */ }
      run.source.disconnect()
    }
    void run.context.close().catch(() => {})
    this.render(error)
  }

  stop() {
    if (this.playback) this.release(this.playback)
  }

  play(side: Side, start = 0, end?: number) {
    const buffer = this.buffers[side]
    if (!buffer || this.closed || !this.active || document.hidden) return
    const from = Math.max(0, start)
    const until = Math.min(buffer.duration, end ?? buffer.duration)
    if (!Number.isFinite(start) || (end !== undefined && !Number.isFinite(end)) || until <= from) return
    this.stop()
    // Create and resume only in the click handler. A late resume or ended
    // event from an earlier tap must never affect its replacement.
    try {
      const context = new AudioContext()
      const run: Playback = {side, context}
      this.playback = run
      this.render()
      const fail = () => this.release(run, playbackError)
      const begin = () => {
        if (this.playback !== run) return
        if (document.hidden || !this.active) return this.stop()
        clearTimeout(run.timer)
        const source = run.source = context.createBufferSource()
        source.buffer = buffer
        source.connect(context.destination)
        source.onended = () => this.release(run)
        run.timer = setTimeout(fail, (until - from) * 1000 + 3000)
        source.start(0, from, until - from)
      }
      if (context.state === 'running') begin()
      else {
        run.timer = setTimeout(fail, 5000)
        void context.resume().then(begin).catch(fail)
      }
    } catch {
      if (this.playback) this.release(this.playback, playbackError)
      else this.render(playbackError)
    }
  }

  dispose() {
    if (this.closed) return
    this.closed = true
    document.removeEventListener('visibilitychange', this.visibility)
    window.removeEventListener('pagehide', this.leave)
    this.cancelLoad()
    this.stop()
    this.timing = {}
    this.buffers = {}
  }
}

export function useRhythm({model, take, active}: Props) {
  const [display, show] = useState<RhythmState>({error: ''})
  const ref = useRef<RhythmPlayer | null>(null)
  useLayoutEffect(() => {
    const player = new RhythmPlayer(show, take)
    ref.current = player
    return () => {
      ref.current = null
      player.dispose()
    }
  }, [take])
  useLayoutEffect(() => { ref.current?.setModel(model) }, [model, take])
  useLayoutEffect(() => { ref.current?.setActive(active) }, [active, take])
  const play = useCallback((side: Side, start?: number, end?: number) => ref.current?.play(side, start, end), [])
  const stop = useCallback(() => ref.current?.stop(), [])
  return {...display, play, stop}
}
