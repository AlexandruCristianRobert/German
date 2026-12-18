import assert from 'node:assert/strict'
import test from 'node:test'
import {analyzeTiming, type Timing} from '../src/rhythm'

type Channel = Float32Array<ArrayBuffer>
function audio(sampleRate: number, ...channels: Channel[]) {
  return {
    sampleRate, length: channels[0].length, numberOfChannels: channels.length,
    getChannelData: (i: number) => channels[i],
  }
}

function tone(samples: Channel, start: number, end: number, level: number, rate = 16000) {
  for (let i = Math.round(start * rate); i < Math.round(end * rate); i++) {
    samples[i] += level * Math.sin(2 * Math.PI * 200 * i / rate)
  }
}

function checkQuiet(timing: Timing) {
  assert.equal(timing.quiet, true)
  assert.equal(timing.start, 0)
  assert.equal(timing.end, 0)
  assert.deepEqual(timing.pauses, [])
  assert.equal(timing.peaks.length, 100)
  assert.ok(timing.peaks.every(v => Number.isFinite(v) && v >= 0 && v <= 1))
}

test('full timeline, linear peaks and pauses include neither lead-in nor trailing silence as a pause', () => {
  const samples = new Float32Array(4 * 16000)
  tone(samples, .4, 1, .2)
  tone(samples, 1.32, 1.8, .4)
  tone(samples, 2.11, 2.4, .15)
  tone(samples, 3.2, 3.6, .1)
  const before = samples.slice()
  const result = analyzeTiming(audio(16000, samples))
  assert.equal(result.quiet, false)
  assert.equal(result.duration, 4)
  assert.equal(result.start, .4)
  assert.equal(result.end, 3.6)
  assert.deepEqual(result.pauses, [{start: 1, end: 1.32}, {start: 2.4, end: 3.2}])
  assert.equal(result.peaks.length, 100)
  assert.deepEqual(result.peaks.slice(0, 10), Array(10).fill(0))
  assert.equal(result.peaks[10], .5)
  assert.equal(result.peaks[30], 0)
  assert.equal(result.peaks[35], 1)
  assert.equal(result.peaks[80], .25)
  assert.deepEqual(result.peaks.slice(90), Array(10).fill(0))
  assert.deepEqual(samples, before)
})

test('silence, a few stray samples, low room tone and a single short burst have no timing statistics', () => {
  const silence = analyzeTiming(audio(16000, new Float32Array(16000)))
  checkQuiet(silence)
  assert.deepEqual(silence.peaks, Array(100).fill(0))
  assert.equal(silence.duration, 1)
  checkQuiet(analyzeTiming(audio(16000, new Float32Array())))
  checkQuiet(analyzeTiming(audio(16000, new Float32Array([1, NaN, -Infinity]))))
  const samples = new Float32Array(3 * 16000)
  tone(samples, 0, 3, .001)
  for (let i = 1; i < samples.length; i += 3200) samples[i] = -1
  checkQuiet(analyzeTiming(audio(16000, samples)))
  tone(samples, 1, 1.18, .65)
  checkQuiet(analyzeTiming(audio(16000, samples)))
  const sparse = new Float32Array(12 * 16000)
  tone(sparse, 1.3, 1.6, .6)
  tone(sparse, 10, 10.3, .6)
  checkQuiet(analyzeTiming(audio(16000, sparse)))
})

test('a steady microphone tone needs no silent baseline, including a partial final frame', () => {
  const rate = 44100
  const samples = new Float32Array(rate + 213)
  tone(samples, 0, samples.length / rate, .012, rate)
  const result = analyzeTiming(audio(rate, samples))
  assert.equal(result.quiet, false)
  assert.equal(result.start, 0)
  assert.equal(result.end, samples.length / rate)
  assert.equal(result.duration, result.end)
  assert.deepEqual(result.pauses, [])
  assert.equal(Math.max(...result.peaks), 1)
})

test('isolated taps do not extend a phrase, split a pause or drown out a quieter recording', () => {
  const samples = new Float32Array(3 * 16000)
  tone(samples, .4, 1.1, .016)
  tone(samples, 1.6, 2.4, .03)
  for (const at of [.05, 1.3, 2.65]) tone(samples, at, at + .02, .97)
  const result = analyzeTiming(audio(16000, samples))
  assert.equal(result.quiet, false)
  assert.equal(result.start, .4)
  assert.equal(result.end, 2.4)
  assert.deepEqual(result.pauses, [{start: 1.1, end: 1.6}])
})

test('speech-like variation with breath gaps, changing emphasis and continuous room noise', () => {
  const rate = 16000
  const samples = new Float32Array(5 * rate)
  let seed = 41
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const t = i / rate
    const noise = (seed / 2 ** 32 - .5) * .026
    const voiced = t >= .3 && t < 1.2 || t >= 1.29 && t < 2.3 || t >= 2.82 && t < 4.65
    const envelope = .054 + (t < 2 ? .14 : .045) * Math.sin(13 * t) ** 2
    const voice = Math.sin(2 * Math.PI * (135 * t + 6 * t * t)) + .3 * Math.sin(2 * Math.PI * 315 * t)
    samples[i] = noise + (voiced ? envelope * voice : 0)
  }
  const result = analyzeTiming(audio(rate, samples))
  assert.equal(result.quiet, false)
  assert.equal(result.start, .3)
  assert.equal(result.end, 4.65)
  assert.deepEqual(result.pauses, [{start: 2.3, end: 2.82}])
  assert.ok(result.peaks.every(value => value >= 0 && value <= 1))
})

test('channel order, phase and sample rate do not change interval locations', () => {
  const rate = 8000
  const signal = new Float32Array(rate * 2)
  tone(signal, .22, .81, .1, rate)
  tone(signal, 1.51, 1.93, .2, rate)
  const mono = analyzeTiming(audio(rate, signal))
  assert.equal(mono.quiet, false)
  assert.equal(mono.start, .22)
  assert.equal(mono.end, 1.93)
  assert.deepEqual(mono.pauses, [{start: .81, end: 1.51}])
  assert.deepEqual(analyzeTiming(audio(rate, new Float32Array(signal.length), signal)), mono)
  assert.deepEqual(analyzeTiming(audio(rate, signal, signal.map(n => -n))), mono)
})
