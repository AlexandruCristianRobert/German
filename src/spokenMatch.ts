export interface SpokenDifference {
  expected: string
  heard: string
  before: string
  after: string
}

const units = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun',
  'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn']
const tens = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig']

function numberWord(n: number): string {
  if (n < 20) return units[n]
  if (n < 100) {
    const digit = n % 10
    return (digit ? (digit === 1 ? 'ein' : units[digit]) + 'und' : '') + tens[Math.floor(n / 10)]
  }
  const scale = n < 1000 ? 100 : 1000
  const prefix = Math.floor(n / scale)
  return (prefix === 1 ? 'ein' : numberWord(prefix)) + (scale === 100 ? 'hundert' : 'tausend')
    + (n % scale ? numberWord(n % scale) : '')
}

// Keep inflection and umlauts. Only fold specific common spoken or written variants.
const aliases = new Map(Object.entries({
  '€': 'euro', '%': 'prozent', hab: 'habe', habs: 'habees', grad: 'gerade', gern: 'gerne',
  gibts: 'gibtes', gehts: 'gehtes', wars: 'wares', wärs: 'wärees', wär: 'wäre',
  beim: 'beidem', vom: 'vondem', zum: 'zudem', zur: 'zuder', im: 'indem', am: 'andem',
  ins: 'indas', ans: 'andas', fürs: 'fürdas', aufs: 'aufdas', nochmal: 'nocheinmal',
}))

function tokenize(text: string) {
  const raw = text.normalize('NFC').match(/\d{1,3}(?:\.\d{3})+(?!\d)|[\p{L}\p{N}]+(?:['’]\p{L}+)*|[€%]/gu) ?? []
  return raw.map((word, i) => {
    let key = word.toLowerCase().replace(/['’.]/gu, '')
    if (/^(0|[1-9]\d{0,5})$/.test(key)) {
      const measure = /^(€|euro|cent|%|prozent|uhr|mal)$/i.test(raw[i + 1])
      key = key === '1' && measure ? 'ein' : numberWord(Number(key))
    }
    if (key === 'mal' && /^noch$/i.test(raw[i - 1])) key = 'einmal'
    key = (aliases.get(key) ?? key).replaceAll('ß', 'ss').replace(/^ein(hundert|tausend)/, '$1')
    return { word, key }
  })
}

type Tokens = ReturnType<typeof tokenize>
type Step = { cost: number; left: number; right: number; equal: boolean }

function joined(tokens: Tokens, index: number, target: string) {
  let key = ''
  for (let k = index; k < Math.min(index + 4, tokens.length); k++) {
    key += tokens[k].key
    if (key === target) return k - index + 1
    if (!target.startsWith(key)) break
  }
  return 0
}

// A compound split by the recognizer counts as one correspondence in either direction.
// Prefer keeping shared words aligned over a run of unrelated substitutions.
function align(left: Tokens, right: Tokens) {
  const steps: Step[][] = Array.from({ length: left.length + 1 }, () => [])
  for (let i = left.length; i >= 0; i--) {
    for (let j = right.length; j >= 0; j--) {
      if (i === left.length && j === right.length) {
        steps[i][j] = { cost: 0, left: 0, right: 0, equal: true }
        continue
      }
      let best: Step = { cost: Infinity, left: 0, right: 0, equal: false }
      function consider(a: number, b: number, cost: number) {
        const total = steps[i + a][j + b].cost + cost
        if (total < best.cost) best = { cost: total, left: a, right: b, equal: cost === 0 }
      }
      if (i < left.length && j < right.length) {
        const a = joined(left, i, right[j].key)
        const b = joined(right, j, left[i].key)
        if (a) consider(a, 1, 0)
        else if (b) consider(1, b, 0)
        else consider(1, 1, 1.5)
      }
      if (i < left.length) consider(1, 0, 1)
      if (j < right.length) consider(0, 1, 1)
      steps[i][j] = best
    }
  }
  return steps
}

/** Undefined means no comparison is available. Never expose a hidden target, even as context. */
export function spokenMatch(expected: string | undefined, heard: string, visible: boolean): SpokenDifference[] | undefined {
  if (!visible || !expected || !heard) return
  const left = tokenize(expected), right = tokenize(heard)
  if (!left.length || !right.length || left.length * right.length > 200_000) return
  const steps = align(left, right)
  const result: SpokenDifference[] = []
  let i = 0, j = 0
  while (i < left.length || j < right.length) {
    const step = steps[i][j]
    if (step.equal) {
      i += step.left
      j += step.right
      continue
    }
    const start = i, heardStart = j
    while (!steps[i][j].equal) {
      const next = steps[i][j]
      i += next.left
      j += next.right
    }
    result.push({
      expected: left.slice(start, i).map(t => t.word).join(' '),
      heard: right.slice(heardStart, j).map(t => t.word).join(' '),
      before: left[start - 1]?.word ?? '',
      after: left[i]?.word ?? '',
    })
  }
  return result
}
