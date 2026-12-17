function words(text: string) {
  // Keep the original UTF-16 offsets for selecting text in a textarea.
  return Array.from(text.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu), match => {
    const value = match[0].normalize('NFC')
    return {value, lower: value.toLocaleLowerCase('de'), start:match.index, end:match.index+match[0].length}
  })
}
export const wordCount = (text: string) => words(text).length

type Word = ReturnType<typeof words>[number]
export type Correction = {
  kind: 'different' | 'case' | 'missing' | 'extra'
  expected: string
  actual: string
  start: number
  end: number
  before: string
  after: string
}

// Align a near miss with its intended word rather than a nearby omitted word.
function nearMiss(a: string, b: string) {
  if (Math.abs(a.length-b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(i + Number(a.length >= b.length)) === b.slice(i + Number(b.length >= a.length))
}

function replacement(a: Word, b: Word) {
  if (a.value === b.value) return 0
  if (a.lower === b.lower) return 1
  return nearMiss(a.lower,b.lower) ? 5 : 9
}

export function compareDictation(transcript: string, draft: string) {
  const target = words(transcript)
  const typed = words(draft)
  const m = target.length
  const n = typed.length
  // Weighted word edit distance. A gap costs less than replacing a whole
  // word, but two gaps cost more. The weights affect alignment, not grading.
  const gap = 6
  const cost = Array.from({length:m+1}, () => new Int32Array(n+1))
  for (let i=0; i<=m; i++) cost[i][0] = i*gap
  for (let j=0; j<=n; j++) cost[0][j] = j*gap
  for (let i=1; i<=m; i++) {
    for (let j=1; j<=n; j++) {
      cost[i][j] = Math.min(
        cost[i-1][j-1] + replacement(target[i-1],typed[j-1]),
        cost[i-1][j] + gap,
        cost[i][j-1] + gap,
      )
    }
  }

  const errors: Correction[] = []
  const phrase = (list: Word[]) => list.map(w => w.value).join(' ')
  let correct = 0, extra = 0
  let i = m, j = n
  while (i || j) {
    const right = i, end = j
    let kind: Correction['kind']
    if (i && j && cost[i][j] === cost[i-1][j-1] + replacement(target[i-1], typed[j-1])) {
      i--
      j--
      if (target[i].value === typed[j].value) { correct++; continue }
      kind = target[i].lower === typed[j].lower ? 'case' : 'different'
    } else if (i && cost[i][j] === cost[i-1][j]+gap) {
      kind = 'missing'
      do { i-- } while (i && cost[i][j] === cost[i-1][j]+gap)
    } else {
      kind = 'extra'
      do { j-- } while (j && cost[i][j] === cost[i][j-1]+gap)
      extra += end-j
    }
    const start = typed[j]?.start ?? typed[j-1]?.end ?? 0
    errors.push({
      kind, start, end: end === j ? start : typed[end-1].end,
      actual: phrase(typed.slice(j,end)), expected: phrase(target.slice(i,right)),
      before: phrase(target.slice(Math.max(0,i-3),i)), after: phrase(target.slice(right,right+3)),
    })
  }
  return {correct, total:m, extra, errors:errors.reverse()}
}

// A review earns one daily exercise per lesson in a tab. No draft or answer
// is sent to storage. Retain the in-memory guard when storage is disabled.
export function createReviewTracker(storage: () => Pick<Storage,'getItem'|'setItem'>) {
  const seen = new Set<string>()
  return (lessonId: string) => {
    if (seen.has(lessonId)) return false
    seen.add(lessonId)
    const key = 'sprachwerk.dictation.v1.'+lessonId
    try {
      const session = storage()
      if (session.getItem(key) === '1') return false
      session.setItem(key,'1')
    } catch { /* The in-memory set still prevents repeat credit. */ }
    return true
  }
}
