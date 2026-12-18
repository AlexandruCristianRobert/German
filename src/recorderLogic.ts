export interface RecorderState {
  phase: 'idle' | 'waiting' | 'recording' | 'finishing' | 'model' | 'own'
  hasTake: boolean
  error: string
}

export const initialRecorder: RecorderState = { phase: 'idle', hasTake: false, error: '' }

export interface RecorderMedia {
  request: () => Promise<MediaStream>
  capture: (stream: MediaStream) => MediaRecorder
  player: () => HTMLAudioElement
  url: (blob: Blob) => string
  revoke: (url: string) => void
}

const browser: RecorderMedia = {
  request: async () => {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new DOMException('Recording unavailable', 'NotSupportedError')
    }
    return navigator.mediaDevices.getUserMedia({ audio: true })
  },
  capture: stream => new MediaRecorder(stream),
  player: () => new Audio(),
  url: blob => URL.createObjectURL(blob),
  revoke: url => URL.revokeObjectURL(url),
}

const captureError = 'Die Aufnahme ist fehlgeschlagen. Prüfe dein Mikrofon und versuche es erneut.'

function micError(error: unknown) {
  switch ((error as { name?: string } | null)?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Kein Mikrofonzugriff. Erlaube das Mikrofon in den Website-Einstellungen oder sprich ohne Aufnahme nach.'
    case 'NotFoundError':
      return 'Kein Mikrofon gefunden. Schließe ein Mikrofon an oder sprich ohne Aufnahme nach.'
    case 'NotSupportedError':
      return 'Aufnahmen sind hier nicht verfügbar. Du kannst den Satz auch ohne Aufnahme nachsprechen.'
    default: return captureError
  }
}

function release(stream?: MediaStream) {
  stream?.getTracks().forEach(track => track.stop())
}

// One instance owns one line. An operation number invalidates late permission
// grants, recorder events and pending playback promises after cancellation.
export class SentenceRecorder {
  private phase = initialRecorder.phase
  private operation = 0
  private closed = false
  private take = ''
  private stream?: MediaStream
  private mic?: MediaRecorder
  private audio?: HTMLAudioElement
  private timer?: ReturnType<typeof setTimeout>

  constructor(
    private readonly update: (state: RecorderState) => void,
    private readonly media: RecorderMedia = browser,
    private readonly durationMs = 30_000,
  ) {}

  get recordingUrl() { return this.take }

  private move(phase: RecorderState['phase'], error = '') {
    this.phase = phase
    if (!this.closed) this.update({ phase, hasTake: !!this.take, error })
  }

  private reset(error = '') {
    this.operation++
    clearTimeout(this.timer)
    if (this.mic) {
      this.mic.onstart = this.mic.ondataavailable = this.mic.onstop = this.mic.onerror = null
      try { if (this.mic.state !== 'inactive') this.mic.stop() } catch { /* Already stopped */ }
      this.mic = undefined
    }
    release(this.stream)
    this.stream = undefined
    if (this.audio) {
      this.audio.onended = this.audio.onerror = null
      this.audio.pause()
      this.audio.removeAttribute('src')
      this.audio = undefined
    }
    this.move('idle', error)
  }

  async record() {
    if (this.closed || this.phase !== 'idle') return
    const id = ++this.operation
    this.move('waiting')
    try {
      const stream = await this.media.request()
      if (id !== this.operation) return release(stream)
      this.stream = stream
      const mic = this.mic = this.media.capture(stream)
      const chunks: Blob[] = []
      mic.ondataavailable = e => { if (id === this.operation && e.data.size) chunks.push(e.data) }
      mic.onerror = () => { if (id === this.operation) this.reset(captureError) }
      mic.onstop = () => {
        if (id !== this.operation) return
        if (!chunks.length) return this.reset('Die Aufnahme ist leer. Sprich den Satz bitte noch einmal ein.')
        try {
          const blob = new Blob(chunks, { type: mic.mimeType || chunks[0].type })
          const next = this.media.url(blob)
          // Keep the previous take if permission, recording or conversion failed.
          if (this.take) this.media.revoke(this.take)
          this.take = next
          this.reset()
        } catch { this.reset(captureError) }
      }
      // Permission may arrive well before the device starts delivering audio.
      mic.onstart = () => {
        if (id === this.operation && this.phase === 'waiting') this.move('recording')
      }
      mic.start()
      if (id !== this.operation) return
      this.timer = setTimeout(() => this.stop(), this.durationMs)
    } catch (error) {
      if (id === this.operation) this.reset(micError(error))
    }
  }

  stop() {
    if (this.closed || this.phase === 'idle' || this.phase === 'finishing') return
    if (this.phase !== 'recording' || !this.mic) return this.reset()
    clearTimeout(this.timer)
    this.move('finishing')
    // Some devices fail without a final data event. Never leave controls locked.
    this.timer = setTimeout(() => this.reset(captureError), 4_000)
    try { if (this.mic.state !== 'inactive') this.mic.stop() }
    catch { this.reset(captureError) }
    release(this.stream)
    this.stream = undefined
  }

  play(model?: string, speed = 1) {
    if (this.closed || this.phase !== 'idle' || !this.take) return
    // Reuse a single audio element so a comparison cannot overlap itself.
    const start = (source: string, isModel: boolean) => {
      const id = ++this.operation
      const fail = () => {
        if (id === this.operation) this.reset(isModel
          ? 'Das Vorbild ist gerade nicht verfügbar. Du kannst deine Aufnahme einzeln anhören.'
          : 'Deine Aufnahme lässt sich nicht abspielen. Versuche es erneut oder nimm den Satz neu auf.')
      }
      clearTimeout(this.timer)
      this.timer = setTimeout(fail, 60_000)
      this.move(isModel ? 'model' : 'own')
      try {
        const audio = this.audio ??= this.media.player()
        audio.onerror = fail
        audio.onended = () => {
          if (id !== this.operation) return
          if (isModel) start(this.take, false)
          else this.reset()
        }
        audio.src = source
        audio.defaultPlaybackRate = audio.playbackRate = isModel ? speed : 1
        void audio.play().catch(fail)
      } catch { fail() }
    }
    start(model || this.take, !!model)
  }

  discard() {
    if (this.take) this.media.revoke(this.take)
    this.take = ''
    this.reset()
  }

  dispose() {
    this.closed = true
    this.discard()
  }
}
