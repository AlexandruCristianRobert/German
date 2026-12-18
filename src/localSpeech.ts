import { SentenceRecorder, type RecorderMedia } from './recorderLogic'

export type SpeechState = {
  phase: 'idle' | 'waiting' | 'recording' | 'finishing' | 'transcribing'
  error: string
  transcript?: string
}

type Decoded = Pick<AudioBuffer, 'sampleRate' | 'length' | 'numberOfChannels' | 'getChannelData'>
export interface SpeechIO extends Pick<RecorderMedia, 'request' | 'capture'> {
  decode: (data: ArrayBuffer) => Promise<Decoded>
  fetch: (url: string, init: RequestInit) => Promise<Response>
}

const sampleRate = 16_000
const browser: SpeechIO = {
  request: async () => {
    if (globalThis.location?.hostname !== '127.0.0.1' || typeof OfflineAudioContext === 'undefined' ||
      typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new DOMException('Recording unavailable', 'NotSupportedError')
    }
    return navigator.mediaDevices.getUserMedia({ audio: true })
  },
  capture: stream => new MediaRecorder(stream),
  // Decoding resamples to the context rate. Its output can still be stereo.
  decode: data => new OfflineAudioContext(1, 1, sampleRate).decodeAudioData(data),
  fetch: (url, init) => fetch(url, init),
}

export class SpeechError extends Error {}
const invalidAudio = 'Die Aufnahme lässt sich nicht lesen. Nimm deinen Text bitte erneut auf.'
const interrupted = 'Die Aufnahme wurde unterbrochen. Versuche es bitte noch einmal.'
const unavailable = 'Die lokale Spracherkennung ist nicht erreichbar. Prüfe, ob der lokale Dienst läuft.'
const silence = 'Keine Sprache erkannt. Sprich etwas deutlicher und versuche es noch einmal.'
const timeout = 'Die Erkennung dauert zu lange. Versuche es mit einer kürzeren Aufnahme.'

/** Convert resampled channels to mono signed 16-bit little-endian PCM without a WAV header. */
export function pcmBase64(audio: Decoded): string {
  const { length, numberOfChannels } = audio
  if (audio.sampleRate !== sampleRate || !numberOfChannels) throw new SpeechError(invalidAudio)
  if (length < sampleRate / 4) throw new SpeechError('Die Aufnahme ist zu kurz. Sprich bitte einen ganzen Satz.')
  if (length > sampleRate * 46) throw new SpeechError('Die Aufnahme ist zu lang. Sprich höchstens 45 Sekunden.')
  const channels = Array.from({ length: numberOfChannels }, (_, i) => audio.getChannelData(i))
  const bytes = new Uint8Array(length * 2)
  const pcm = new DataView(bytes.buffer)
  for (let i = 0; i < length; i++) {
    let sum = 0
    for (const data of channels) sum += data[i]
    const sample = Math.min(1, Math.max(-1, sum / numberOfChannels))
    pcm.setInt16(i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true)
  }
  // Each chunk except the last ends on a complete base64 group.
  const chunkSize = 3 * 8192
  let encoded = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    encoded += btoa(String.fromCharCode(...bytes.subarray(i, i + chunkSize)))
  }
  return encoded
}

function responseError(status: number) {
  switch (status) {
    case 400: case 413: return invalidAudio
    case 429: return 'Die Spracherkennung ist gerade beschäftigt. Versuche es gleich noch einmal.'
    case 503: return 'Die lokale Spracherkennung ist noch nicht eingerichtet.'
    case 408: case 504: return timeout
    default: return unavailable
  }
}

// Only an explicit 422 means the recognizer detected no speech. A malformed
// success response must never be treated as a pause in a longer recording.
export async function transcribePcm(pcm: string, signal: AbortSignal, io: Pick<SpeechIO, 'fetch'> = browser) {
  signal.throwIfAborted()
  const response = await io.fetch('./api/transcribe', {
    method: 'POST', mode: 'same-origin', redirect: 'error', credentials: 'omit', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Sprachwerk': '1' },
    body: JSON.stringify({ pcm }), signal,
  })
  signal.throwIfAborted()
  if (response.status === 422) return undefined
  if (!response.ok) throw new SpeechError(responseError(response.status))
  const result: unknown = await response.json()
  signal.throwIfAborted()
  if (!result || typeof result !== 'object' || !('text' in result) || typeof result.text !== 'string' ||
    result.text.trim().length > 3000) {
    throw new SpeechError('Die lokale Spracherkennung hat keine gültige Antwort geliefert.')
  }
  const text = result.text.trim()
  if (!text) throw new SpeechError(silence)
  return text
}

interface Session {
  capture: SentenceRecorder
  abort: AbortController
  timer?: ReturnType<typeof setTimeout>
}

export class LocalSpeech {
  private active?: Session
  private closed = false

  constructor(private readonly onState: (s: SpeechState) => void, private readonly io: SpeechIO = browser) {}

  async start() {
    if (this.closed || this.active) return
    const abort = new AbortController()
    let clip: Blob | undefined
    let finishing = false
    const media: RecorderMedia = {
      request: () => {
        abort.signal.throwIfAborted()
        return this.io.request()
      },
      capture: stream => this.io.capture(stream),
      // SentenceRecorder normally returns a playback URL. Keep just the blob
      // for this session and give the recorder an opaque handle instead.
      url: data => { clip = data; return 'speech' },
      revoke: () => { clip = undefined },
      player: () => { throw new Error('Playback is disabled') },
    }
    const capture = new SentenceRecorder(({ phase, error }) => {
      if (abort.signal.aborted) return
      if (phase === 'waiting' || phase === 'recording' || phase === 'finishing') {
        finishing = phase === 'finishing'
        this.onState({ phase, error })
      } else if (phase === 'idle') {
        // Only a deliberate stop or the recording limit should send audio.
        if (error || !clip || !finishing) this.finish(error || (clip ? interrupted : ''))
        else void this.transcribe(clip, abort.signal)
      }
    }, media, 45_000)
    this.active = { capture, abort }
    await capture.record()
  }

  stop() { this.active?.capture.stop() }
  cancel() { this.finish() }

  dispose() {
    this.closed = true
    this.finish()
  }

  private finish(error = '', transcript?: string) {
    const session = this.active
    if (!session) return
    this.active = undefined
    clearTimeout(session.timer)
    session.abort.abort()
    session.capture.dispose()
    if (!this.closed) this.onState(transcript ? { phase: 'idle', error: '', transcript } : { phase: 'idle', error })
  }

  private async transcribe(clip: Blob, signal: AbortSignal) {
    const session = this.active!
    session.capture.dispose()
    session.timer = setTimeout(() => { if (!signal.aborted) this.finish(timeout) }, 90_000)
    this.onState({ phase: 'transcribing', error: '' })
    let fallback = invalidAudio
    try {
      signal.throwIfAborted()
      const data = await clip.arrayBuffer()
      signal.throwIfAborted()
      const decoded = await this.io.decode(data)
      signal.throwIfAborted()
      const pcm = pcmBase64(decoded)
      fallback = unavailable
      const text = await transcribePcm(pcm, signal, this.io)
      signal.throwIfAborted()
      if (!text) throw new SpeechError(silence)
      this.finish('', text)
    } catch (error) {
      if (!signal.aborted) this.finish(error instanceof SpeechError ? error.message : fallback)
    }
  }
}
