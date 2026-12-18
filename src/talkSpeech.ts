import { pcmBase64, SpeechError, transcribePcm } from './localSpeech'

const rate = 16_000
const minPart = 30 * rate
const maxPart = 44 * rate
const invalid = 'Die Aufnahme lässt sich nicht lesen. Nimm deinen Beitrag bitte erneut auf.'
const timeout = 'Die Spracherkennung dauert zu lange. Versuche es mit einer kürzeren Aufnahme.'

function checkTake(url: string) {
  const here = globalThis.location
  if (here?.hostname === '127.0.0.1' && url.startsWith('blob:' + here.origin + '/')) {
    try {
      if (new URL(url).origin === here.origin) return
    } catch { /* Invalid object URL */ }
  }
  throw new SpeechError('Die lokale Spracherkennung ist nur für Aufnahmen dieser Seite auf 127.0.0.1 verfügbar.')
}

async function decode(url: string, signal: AbortSignal) {
  if (typeof OfflineAudioContext === 'undefined') {
    throw new SpeechError('Dein Browser kann Aufnahmen hier nicht für die Spracherkennung vorbereiten.')
  }
  const response = await fetch(url, {
    signal, mode: 'same-origin', redirect: 'error', credentials: 'omit', cache: 'no-store',
  })
  if (!response.ok) throw new SpeechError(invalid)
  const data = await response.arrayBuffer()
  signal.throwIfAborted()
  // decodeAudioData resamples each channel. pcmBase64 mixes the channels later.
  return new OfflineAudioContext(1, 1, rate).decodeAudioData(data)
}

// Use the quietest 240 ms window near a boundary, breaking ties in favour
// of even lengths. Cuts are sample offsets. No silence or speech is trimmed.
function partition(audio: AudioBuffer) {
  const { length, sampleRate, numberOfChannels } = audio
  if (sampleRate !== rate || !numberOfChannels || !Number.isInteger(length)) throw new SpeechError(invalid)
  if (length < rate) throw new SpeechError('Die Aufnahme ist zu kurz. Sprich mindestens eine Sekunde lang.')
  // Allow for the final encoder frame when the recorder stops at three minutes.
  if (length > 181 * rate) throw new SpeechError('Die Aufnahme ist zu lang. Sprich höchstens drei Minuten.')

  const frame = rate / 100
  const energy = new Float64Array(Math.ceil(length / frame))
  const channels = Array.from({ length: numberOfChannels }, (_, i) => audio.getChannelData(i))
  for (const channel of channels) {
    if (channel.length !== length) throw new SpeechError(invalid)
    for (let i = 0, f = 0; i < length; f++) {
      const end = Math.min(i + frame, length)
      let sum = 0
      for (; i < end; i++) sum += channel[i] * channel[i]
      if (!Number.isFinite(sum)) throw new SpeechError(invalid)
      energy[f] += sum
    }
  }

  const parts = []
  for (let start = 0; start < length;) {
    let end = length
    const remaining = length - start
    if (remaining > maxPart) {
      const target = (start + remaining / Math.ceil(remaining / maxPart)) / frame
      // Only the final part may be shorter than 30 s. Avoid short fragments.
      const last = Math.floor(Math.min(start + maxPart, length - 10 * rate) / frame)
      let best = (start + minPart) / frame
      let quietest = Infinity
      for (let f = best; f <= last; f++) {
        let power = 0
        for (let j = f - 12; j < f + 12; j++) power += energy[j]
        if (power < quietest || (power === quietest && Math.abs(f - target) < Math.abs(best - target))) {
          best = f
          quietest = power
        }
      }
      end = best * frame
    }
    const slice = channels.map(channel => channel.subarray(start, end))
    parts.push({ length: end - start, sampleRate, numberOfChannels, getChannelData: (i: number) => slice[i] })
    start = end
  }
  return parts
}

/** Call only on the learner's request. The recorder retains ownership of its URL. */
export async function transcribeTake(
  url: string, signal: AbortSignal, onProgress: (part: number, total: number) => void,
): Promise<string> {
  signal.throwIfAborted()
  checkTake(url)
  const session = new AbortController()
  const cancel = () => session.abort(signal.reason)
  signal.addEventListener('abort', cancel, { once: true })
  // Decoding cannot itself be cancelled. A late decoder must never initiate a POST.
  const stopped = new Promise<never>((_, reject) => {
    session.signal.addEventListener('abort', () => reject(session.signal.reason), { once: true })
  })
  const expire = () => session.abort(new SpeechError(timeout))
  const deadline = Date.now() + 240_000
  let timer = setTimeout(expire, 30_000)
  let part = 0
  try {
    const audio = await Promise.race([decode(url, session.signal), stopped])
    session.signal.throwIfAborted()
    const parts = partition(audio)
    const texts: string[] = []
    for (const clip of parts) {
      session.signal.throwIfAborted()
      clearTimeout(timer)
      if (Date.now() >= deadline) throw new SpeechError(timeout)
      timer = setTimeout(expire, Math.min(90_000, deadline - Date.now()))
      onProgress(++part, parts.length)
      session.signal.throwIfAborted()
      const reply = transcribePcm(pcmBase64(clip), session.signal)
      const text = await Promise.race([reply, stopped])
      session.signal.throwIfAborted()
      if (text !== undefined) texts.push(text)
    }
    if (!texts.length) throw new SpeechError('Keine Sprache erkannt. Sprich bitte etwas deutlicher.')
    return texts.join(' ')
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof SpeechError) throw error
    throw new Error(part ? 'Die lokale Spracherkennung konnte Abschnitt ' + part + ' nicht verarbeiten. Bitte versuche es erneut.' : invalid)
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
  }
}
