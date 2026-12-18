import { ownLimits, type OwnDraft } from './ownTypes'

const sentences=typeof Intl.Segmenter==='function'?new Intl.Segmenter('de',{granularity:'sentence'}):null

export function ownSentences(example:string){
  const parts=sentences?Array.from(sentences.segment(example),item=>item.segment):
    example.split(/(?<=[.!?…])\s+|\r?\n/u)
  return parts.map(part=>part.trim()).filter(Boolean)
}

// Keep offsets into the original sentence. Rejoining tokens would lose
// punctuation, non-breaking spaces and the exact spelling of a phrase.
export function ownWords(sentence:string){
  const word=/\.?[\p{L}\p{N}][\p{L}\p{M}\p{N}_]*(?:[-‑’'./][\p{L}\p{N}][\p{L}\p{M}\p{N}_]*)*(?:\+\+|#)?/gu
  return Array.from(sentence.matchAll(word),m=>({text:m[0],start:m.index,end:m.index+m[0].length}))
}

export function ownRange(sentence:string,first:number,last:number){
  const words=ownWords(sentence)
  const left=words[Math.min(first,last)]
  const right=words[Math.max(first,last)]
  if(!left||!right||right.end-left.start>ownLimits.gap)return
  return sentence.slice(left.start,right.end)
}

export function withExample(draft:OwnDraft,example:string):OwnDraft{
  return {...draft,example,gap:example.includes(draft.gap.trim())?draft.gap:''}
}

export function withGap(draft:OwnDraft,gap:string,keepTerm:boolean):OwnDraft{
  const word=gap.trim()
  const auto=(!keepTerm||!draft.term.trim())&&word&&draft.example.includes(word)
  return {...draft,gap,term:auto?word:draft.term}
}
