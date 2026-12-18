import { nextReview, type Rating } from './learning'
import type { OwnCard } from './ownTypes'

const normalized=(s:string)=>s.normalize('NFC').trim().replace(/\s+/gu,' ')
const expanded=(s:string)=>s.replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue')
const bare=(s:string)=>s.replaceAll('ä','a').replaceAll('ö','o').replaceAll('ü','u')
const article=/^(?:der|die|das|des|dem|den|ein|eine|einer|eines|einem|einen) /u

// An empty hint means an exact match, allowing only equivalent Unicode and spacing.
// Describe differences from the learner's own wording, not general language errors.
export function ownHint(input:string,answer:string):string {
  const value=normalized(input)
  const target=normalized(answer)
  if(!value)return 'Schreib deine Antwort ins Feld.'
  if(value===target)return ''
  const a=value.toLocaleLowerCase('de')
  const b=target.toLocaleLowerCase('de')
  if(a===b)return 'Die Buchstaben stimmen. Prüfe die Groß- und Kleinschreibung.'
  if(a.replace(article,'')===b.replace(article,''))return 'Prüfe, welcher Artikel auf deiner Karte steht und ob er dazugehört.'
  if(a.replaceAll(' ','')===b.replaceAll(' ',''))return 'Prüfe, wo auf deiner Karte Leerzeichen stehen.'
  if(a.replaceAll('ß','ss')===b.replaceAll('ß','ss'))return 'Achte auf den Unterschied zwischen „ß“ und „ss“.'
  if(expanded(a)===expanded(b)||bare(a)===bare(b))return 'Prüfe die Umlaute. Auf der Karte zählt die genaue Schreibweise, etwa „ä“ oder „ae“.'

  // Compare whole Unicode characters, including when a term contains a symbol.
  const left=Array.from(a),right=Array.from(b)
  let i=0
  while(i<left.length&&left[i]===right[i])i++
  const rest=(letters:string[],skip:number)=>letters.slice(i+skip).join('')
  if(left.length===right.length){
    if(rest(left,1)===rest(right,1))return 'An einer Stelle steht ein anderes Zeichen. Prüfe Zeichen '+(i+1)+'.'
    if(left[i]===right[i+1]&&left[i+1]===right[i]&&rest(left,2)===rest(right,2)){
      return 'Zwei benachbarte Zeichen sind vertauscht. Schau ab Stelle '+(i+1)+' nach.'
    }
  }
  if(rest(left,0)===rest(right,1))return 'Ein Zeichen fehlt an Stelle '+(i+1)+'.'
  if(rest(left,1)===rest(right,0))return 'An Stelle '+(i+1)+' steht ein Zeichen zu viel.'
  return 'Deine Antwort weicht von der Karte ab. Andere Formulierungen können ebenfalls passen.'
}

export function ownInterval(card:OwnCard,rating:Rating,now:number):string {
  const next=nextReview(card.review,rating,now)
  if(next===card.review)return 'am '+new Date(next.due).toLocaleString('de-DE',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})
  const delay=next.due-now
  if(delay<86_400_000)return 'in '+Math.round(delay/60_000)+' Min.'
  const days=delay/86_400_000
  return days===1?'in 1 Tag':'in '+days+' Tagen'
}
