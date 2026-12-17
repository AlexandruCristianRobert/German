export type Change = { kind: 'keep' | 'remove' | 'add'; text: string }

// Preserve the original characters, case and spacing. A word can contain
// combining accents, apostrophes and internal hyphens, as in „E-Mail“.
function tokens(text: string) {
  return text.match(/[\p{L}\p{N}\p{M}]+(?:[-'’‐‑][\p{L}\p{N}\p{M}]+)*|\r\n|[\t\p{Zs}]+|./gsu) ?? []
}

interface Match { left: number; right: number; previous?: Match }

// A sparse longest common subsequence. Each chain stores the earliest
// ending position of a match of its length. Scan positions backwards so
// one old word can never supply two words in the same chain.
function align(a: string[], b: string[]) {
  const positions = new Map<string, number[]>()
  b.forEach((value, i) => {
    // Shared spaces alone should not split a rewritten phrase.
    if (!value.trim() && !value.includes('\n')) return
    const list = positions.get(value)
    if (list) list.push(i)
    else positions.set(value, [i])
  })

  const chains: Match[] = []
  // Repeated tokens could create millions of pairs. For those tokens
  // consider a window near the same relative position in both drafts.
  const limit = Math.max(1, Math.floor(64_000 / Math.max(1, a.length)))
  a.forEach((value, left) => {
    const list = positions.get(value)
    if (!list) return
    const center = Math.floor(left / a.length * list.length)
    const start = Math.max(0, Math.min(list.length - limit, center - Math.floor(limit / 2)))
    for (let k = Math.min(start + limit, list.length) - 1; k >= start; k--) {
      const right = list[k]
      let low = 0, high = chains.length
      while (low < high) {
        const mid = Math.floor((low + high) / 2)
        if (chains[mid].right < right) low = mid + 1
        else high = mid
      }
      if (chains[low]?.right !== right) chains[low] = { left, right, previous: chains[low - 1] }
    }
  })
  const anchors: Match[] = []
  for (let m = chains.at(-1); m; m = m.previous) anchors.push(m)
  return anchors.reverse()
}

export function textDiff(before: string, after: string) {
  const parts: Change[] = []
  let changes = 0
  function append(kind: Change['kind'], text: string) {
    if (!text) return
    const last = parts.at(-1)
    if (last?.kind === kind) last.text += text
    else parts.push({ kind, text })
  }

  if (before === after) {
    append('keep', before)
    return { parts, changes }
  }

  const a = tokens(before)
  const b = tokens(after)
  let i = 0, j = 0
  const anchors = align(a, b)
  anchors.push({ left: a.length, right: b.length })
  for (const { left, right } of anchors) {
    // Trim identical spacing and words from each gap. A substitution
    // remains a single change with the old text followed by the new.
    const from = i
    while (i < left && j < right && a[i] === b[j]) { i++; j++ }
    append('keep', a.slice(from, i).join(''))
    let tail = 0
    while (left - tail > i && right - tail > j && a[left - tail - 1] === b[right - tail - 1]) tail++
    if (i < left - tail || j < right - tail) {
      changes++
      append('remove', a.slice(i, left - tail).join(''))
      append('add', b.slice(j, right - tail).join(''))
    }
    append('keep', a.slice(left - tail, left + 1).join(''))
    i = left + 1
    j = right + 1
  }
  return { parts, changes }
}
