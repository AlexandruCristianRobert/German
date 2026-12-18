// Read the actual elapsed time rather than counting timer callbacks. A busy
// tab may miss ticks, and finalizing a recording can take several seconds.
export function takeSeconds(start: number, now: number, limit: number, finished = false) {
  const elapsed = Math.max(0, now - start) / 1000
  const seconds = finished ? Math.max(1, Math.round(elapsed)) : Math.floor(elapsed)
  return Math.min(limit, seconds)
}

export function takeClock(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
