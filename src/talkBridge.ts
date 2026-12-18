import type { Talk } from './content/talks'

// Consume this draft in the same tab, without embedding a transcript in the URL or backup.
let pending:{id:string;text:string}|undefined
function clearPending(){
  pending=undefined
  if(typeof window==='undefined')return
  window.removeEventListener('hashchange',watchRoute)
  window.removeEventListener('pagehide',clearPending)
}
function watchRoute(event:HashChangeEvent){
  if(!pending||new URL(event.newURL).hash!=='#tutor/conversation/vortrag/'+pending.id)clearPending()
}
export const talkMarker='\n\nMein Beitrag\n'
export function prepareTalk(t:Talk,question:0|1,speech:string,reply:string){
  clearPending()
  const task='Ich übe einen Kurzvortrag auf B2-Niveau. '+t.situation+'\nPublikum: '+t.audience
  const lines=[
    speech.trim()?'Vortrag\n'+speech.trim():'',
    reply.trim()?'Rückfrage\n'+t.questions[question]+'\nAntwort\n'+reply.trim():'',
  ].filter(Boolean)
  const text=lines.length?task+'\nGib mir einen konkreten Tipp zu Aufbau oder Ausdruck, korrigiere gegebenenfalls meine Formulierung und stelle mir eine weitere Rückfrage. Beurteile nur den Text.'+talkMarker+lines.join('\n\n'):
    task+'\nStell mir als Zuhörer eine kritische Rückfrage auf Deutsch. Warte auf meine Antwort und hilf mir dann bei der Formulierung.'
  if(text.length>8000)throw Error('Kürze deinen Beitrag vor der Übernahme in den Chat.')
  pending={id:t.id,text}
  if(typeof window!=='undefined'){
    window.addEventListener('hashchange',watchRoute)
    window.addEventListener('pagehide',clearPending)
  }
}
export function takeTalk(id:string) {
  const draft=pending
  clearPending()
  return draft?.id===id?draft.text:''
}

// The tutor usually corrects the final sentence, but may revise an entire
// presentation. Compare like-sized passages without saving the task or the
// audience's question as part of the learner's text.
export function talkOriginal(value:string,correction:string){
  const at=value.indexOf(talkMarker)
  if(at<0)return value
  const body=value.slice(at+talkMarker.length)
  const speech=body.split('\n\nRückfrage\n')[0].replace(/^Vortrag\n/u,'').trim()
  const answer=body.lastIndexOf('\nAntwort\n')
  const reply=answer>=0?body.slice(answer+9).trim():''
  const presentation=body.startsWith('Rückfrage\n')?'':speech
  const last=reply||presentation
  const sentence=typeof Intl.Segmenter==='function'?
    Array.from(new Intl.Segmenter('de',{granularity:'sentence'}).segment(last)).at(-1)?.segment.trim():last
  const options=[sentence||last,reply,presentation,[presentation,reply].filter(Boolean).join('\n\n')]
  const words=(s:string)=>s.toLocaleLowerCase('de').match(/[\p{L}\p{N}]+/gu)??[]
  const corrected=words(correction)
  const counts=new Map<string,number>()
  for(const word of corrected)counts.set(word,(counts.get(word)??0)+1)
  let best=options[0],score=0
  for(const text of new Set(options.filter(Boolean))){
    const available=new Map(counts)
    const tokens=words(text)
    let matches=0
    for(const word of tokens){
      const count=available.get(word)
      if(count){matches++;available.set(word,count-1)}
    }
    const similarity=2*matches/(tokens.length+corrected.length)
    if(similarity>score){best=text;score=similarity}
  }
  return best
}
