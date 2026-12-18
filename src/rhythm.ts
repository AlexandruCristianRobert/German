type Decoded = Pick<AudioBuffer, 'sampleRate' | 'length' | 'numberOfChannels' | 'getChannelData'>
type Interval = {start: number; end: number}
export type Timing = Interval & {
  duration: number
  peaks: number[]
  pauses: Interval[]
  quiet: boolean
}

// Keep the drawing and all intervals on the original playback timeline.
// The end of an interval is exclusive. No part of the audio is modified.
export function analyzeTiming(audio: Decoded): Timing {
  const {sampleRate, length, numberOfChannels} = audio
  const peaks: number[] = Array(100).fill(0)
  const duration = Number.isFinite(sampleRate) && sampleRate > 0 && Number.isSafeInteger(length) && length > 0
    ? length / sampleRate : 0
  const quiet: Timing = {duration, peaks, start: 0, end: 0, pauses: [], quiet: true}
  if (!duration || !Number.isInteger(numberOfChannels) || numberOfChannels < 1) return quiet

  const channels = Array.from({length: numberOfChannels}, (_, i) => audio.getChannelData(i))
  const frame = Math.max(1, Math.round(sampleRate * .01))
  const levels: number[] = []
  for (let offset = 0; offset < length; offset += frame) {
    const until = Math.min(length, offset + frame)
    let energy = 0
    for (let i = offset; i < until; i++) {
      // Stereo recordings can have a silent channel or opposite polarities.
      let amplitude = 0
      for (const data of channels) {
        const sample = Math.abs(data[i])
        if (sample > amplitude && Number.isFinite(sample)) amplitude = sample
      }
      const bin = Math.floor(i * peaks.length / length)
      peaks[bin] = Math.max(peaks[bin], amplitude)
      energy += amplitude * amplitude
    }
    levels.push(Math.sqrt(energy / (until - offset)))
  }
  const max = Math.max(...peaks)
  if (!max) return quiet
  for (let i = 0; i < peaks.length; i++) peaks[i] /= max

  // Use 10 ms RMS levels, not the waveform peaks. A tap should neither set
  // the speech threshold nor break a pause. Cap the noise estimate so that
  // a sustained sound without a quiet lead-in can still be measured.
  const sorted = levels.slice().sort((a, b) => a - b)
  const floor = sorted[Math.floor(sorted.length * .1)]
  const loud = sorted[Math.floor(sorted.length * .92)]
  const threshold = Math.max(.004, loud * .05, Math.min(floor * 2.5, loud * .3))

  // Bridge up to 20 ms of weak sound within a syllable. Discard isolated
  // bursts under 40 ms before measuring longer gaps between accepted runs.
  const pauses: Interval[] = []
  let start = -1, end = 0, active = 0
  let from = 0, to = 0, run = 0
  for (let i = 0; i < levels.length; i++) {
    const offset = i * frame
    const until = Math.min(length, offset + frame)
    if (levels[i] >= threshold) {
      if (!run) from = offset
      run += until - offset
      to = until
    }
    if (!run || (until < length && until - to <= 2 * frame)) continue
    if (run >= 4 * frame) {
      if (start < 0) start = from
      else if (from - end >= Math.round(.32 * sampleRate)) pauses.push({start: end / sampleRate, end: from / sampleRate})
      end = to
      active += run
    }
    run = 0
  }
  // Avoid reporting a pace for a stray syllable in an otherwise empty take.
  if (active < sampleRate * .25 || active < length * .08) return quiet
  return {duration, peaks, start: start / sampleRate, end: end / sampleRate, pauses, quiet: false}
}
