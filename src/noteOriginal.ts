type Context='git'|'yaml'|'sql'|'dialog'|'radio'|'chat'

// Inspect the message as sent, never the current (possibly edited) exercise.
// An empty result means there is no learner text to offer for a note.
function contributions(text:string,context:Context):string[]{
  if(context==='git'){
    const note=text.split(/(?:^|\n)Meine Nachricht ans Team\n/u)[1]
    if(note!==undefined)return [note.split(/\n\nVerbessere meine Formulierung,/u)[0]]
    if(text.startsWith('Übe mit mir ein Gespräch im Entwicklungsteam auf Deutsch.'))return []
  }
  if(context==='yaml'){
    const comment=text.split(/(?:^|\n)Mein Kommentar: */u).at(-1)!
    if(comment!==text)return [comment]
    if(text.startsWith('Ich übe Azure Pipelines auf Deutsch.'))return []
  }
  if(context==='sql'&&text.startsWith('Ich übe SQL auf Deutsch.'))return []
  if(context==='radio'){
    const opinion=text.split(/(?:^|\n)Meine Meinung\n/u)[1]
    if(opinion!==undefined)return [opinion]
    if(text.startsWith('Diskutiere mit mir diesen Hörbeitrag auf Deutsch.'))return []
  }
  if(context==='dialog'){
    const attempts=text.split(/(?:^|\n)Mein Versuch: */u).slice(1)
    if(attempts.length)return attempts.map(a=>a.split(/\n\n(?:Ziel:|Gib mir zuerst einen kurzen sprachlichen Tipp|Führe die Szene)/u)[0])
    if(text.startsWith('Ich möchte auf B2-Niveau ein Gespräch üben.'))return []
  }
  if(text.startsWith('Lass uns diese Grammatik im Gespräch üben. Hier sind zwei richtige Beispielsätze.'))return []
  return [text]
}

const statements=/^(?:select\s+|create table\s+|from\s+|where\s+|(?:group|order) by\s+|git (?:add|commit|switch|status|restore|merge|revert|cherry-pick|diff|log|branch)\b)/iu
const config=/^(?:-\s+)?(?:trigger|pr|jobs?|stages?|steps?|branches|paths|include|exclude|dependsOn|condition|pool|script|variables):/iu

// Prefer contiguous excerpts. Don't stitch text across code blocks or separate
// dialogue attempts into a sentence that the learner never wrote.
function prose(text:string){
  return text.replace(/(`{3}|~{3})[\s\S]*?(?:\1|$)/gu,'\n\n')
    .split(/\n{2,}/u).map(part=>{
      // A pasted query may start on the very next line. Its continuation
      // lines are not necessarily recognizable as code on their own.
      const lines=part.split('\n')
      const code=lines.findIndex(line=>statements.test(line.trim())||config.test(line.trim()))
      return lines.slice(0,code<0?lines.length:code).join('\n').trim()
    }).filter(part=>/\p{L}/u.test(part))
}

const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('de',{granularity:'sentence'}):undefined
const words=(s:string)=>s.normalize('NFC').toLocaleLowerCase('de').match(/[\p{L}\p{N}]+/gu)??[]

export function noteOriginal(message:string,correction:string,context:Context):string{
  const fields=contributions(message.replace(/\r\n?/gu,'\n').trim(),context)
  const candidates:string[]=[]
  let best=''
  for(const field of fields){
    const parts=prose(field)
    if(!parts.length)continue
    // Keep an ambiguous message intact unless that would bring back code
    // or other speakers' instructions. In that case prefer the last field.
    best=field.trim()===parts.join('\n\n')?field.trim():parts.at(-1)!
    candidates.push(best)
    for(const part of parts){
      candidates.push(part)
      if(segmenter){
        for(const sentence of segmenter.segment(part))candidates.push(sentence.segment.trim())
      }else candidates.push(...part.split(/(?<=[.!?])\s+/u))
    }
  }
  // Compare word counts, ignoring punctuation and word order. Prefer the
  // final sentence on ties. A single shared article is weak evidence for
  // discarding the remainder of an otherwise ambiguous message.
  const corrected=words(correction)
  const counts=new Map<string,number>()
  for(const word of corrected)counts.set(word,(counts.get(word)??0)+1)
  let score=0
  for(const candidate of new Set(candidates.reverse())){
    const tokens=words(candidate)
    const seen=new Map<string,number>()
    let matches=0
    for(const token of tokens){
      const count=seen.get(token)??0
      if(count<(counts.get(token)??0)){
        matches++
        seen.set(token,count+1)
      }
    }
    if(!matches||matches<2&&matches!==corrected.length)continue
    const similarity=2*matches/(tokens.length+corrected.length)
    // An earlier example can already be the corrected version of the
    // last sentence. In that case retain the actual learner error.
    if(candidate===correction.trim()&&score>=.7&&best!==candidate)continue
    if(similarity>=0.4&&similarity>score){
      best=candidate
      score=similarity
    }
  }
  return best
}
