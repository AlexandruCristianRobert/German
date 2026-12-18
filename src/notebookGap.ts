import { textDiff } from './textDiff'

function wording(value: string) {
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

export function sameWording(a: string, b: string): boolean {
  return wording(a) === wording(b)
}

export type NotebookGap = { before: string; answer: string; after: string }

// Keep this a short prose exercise. A note that does not fit remains available
// for the ordinary full rewrite, including notes with code or mixed formatting.
function prose(text: string) {
  return text.length <= 480 && text.trim().length > 0
    && !/[\r\n\u2028\u2029\p{Cf}\x60<>{}\[\]#@_\\\/$+*=|^~]/u.test(text)
    && !/(?:https?:|www\.|[\p{L}\p{N}]\.\p{L}{2,}|[\p{L}\p{N}]\()/iu.test(text)
    && !/\b(?:const|let|var|function|return|import|export|SELECT|INSERT|UPDATE|DELETE)\s+/u.test(text)
    && !/\b(?:select\s+.+?\s+from|insert\s+into|delete\s+from|update\s+\S+\s+set)\b/iu.test(text)
}

// Use the word boundaries from textDiff, retaining the original UTF-16 offsets
// so the bits outside the gap are always verbatim slices of the correction.
function words(text: string) {
  return Array.from(text.matchAll(/[\p{L}\p{N}\p{M}]+(?:[-'’‐‑][\p{L}\p{N}\p{M}]+)*/gu), match => ({
    key: match[0].normalize('NFC'), start: match.index, end: match.index + match[0].length,
  }))
}

function contains(text: string, phrase: string) {
  return (' ' + text + ' ').includes(' ' + phrase + ' ')
}

export function notebookGap(original: string, correction: string): NotebookGap | undefined {
  if (!prose(original) || !prose(correction)) return
  const old = words(original), next = words(correction)
  if (old.length > 60 || next.length > 60) return
  const source = old.map(w => w.key).join(' ')
  const target = next.map(w => w.key).join(' ')
  const letters = (value: string) => value.replace(/[^\p{L}\p{M}\p{N}]/gu, '')
  if (letters(source) === letters(target)) return

  // Ignore independent punctuation or whitespace edits, but never present one
  // arbitrarily chosen correction from several separate lexical changes.
  const { parts, changes } = textDiff(source, target)
  if (changes !== 1) return
  const phrase = parts.find(p => p.kind === 'add')?.text.trim()
  if (!phrase || contains(source, phrase)) return
  const count = phrase.split(' ').length
  const kept = next.length - count
  if (count > 5 || old.length - kept > 5 || kept < 2) return
  const first = parts[0].kind === 'keep' ? parts[0].text.trim().split(' ').length : 0
  const start = next[first].start
  const end = next[first + count - 1].end
  const answer = correction.slice(start, end)
  if (answer.length > 80 || !/^\p{L}[\p{L}\p{M}]*(?:(?:[-'’‐‑]|\s+)\p{L}[\p{L}\p{M}]*)*$/u.test(answer)) return

  const before = correction.slice(0, start), after = correction.slice(end)
  // An unchanged neighbouring sentence cannot supply the context for an
  // entirely rewritten one. Require two anchors in this sentence itself.
  const nearby = before.split(/[.!?…]/u).at(-1) + ' ' + after.split(/[.!?…]/u)[0]
  if (words(nearby).filter(w => /\p{L}/u.test(w.key)).length < 2) return
  const prefix = next.slice(0, first), suffix = next.slice(first + count)
  if ([prefix, suffix].some(side => contains(side.map(w => w.key.toLowerCase()).join(' '), phrase.toLowerCase()))) return
  return { before, answer, after }
}
