import { incidents } from '../src/content/incidents'
import { courses } from '../src/courseLogic'
import { talks } from '../src/content/talks'
import { talkClip } from '../src/talkPractice'
import { grammar } from '../src/content/grammar'
import { corrected } from '../src/grammarLogic'
import { lessons } from '../src/content/index'
import { shadow } from '../src/content/shadow'
import { dialogs } from '../src/content/dialogs'
import { fileName } from '../src/dialogLogic'
import { articles } from '../src/content/reader'
import { articleClip } from '../src/readerTypes'
import { spawnSync } from 'node:child_process'
const parts = lessons.flatMap(l => [
  ['listening', l.listening], ['reading', l.reading], ['speaking', l.speaking.model],
  ...shadow[l.id].lines.map((text,i) => ['shadow-' + i, text]),
  ...l.words.map((w,i) => ['word-' + i, w.de])
].map(([key,text]) => ({file: l.id + '-' + key, text})))
const examples=grammar.flatMap(d=>[
  {file:'form-'+d.id+'-fix',text:corrected(d)},
  {file:'form-'+d.id+'-new',text:d.transfer.replace('___',d.answer[0])},
])
const phrases=courses.mix.map(c=>({file:'kurs-'+c.id,text:c.phrase}))
const updates=incidents.map(t=>({file:'einsatz-'+t.id,text:t.update,role:0}))
const presentations=talks.flatMap(t=>[
  {file:talkClip(t.id,'model'),text:t.model,role:0},
  ...t.questions.map((text,i)=>({file:talkClip(t.id,'ask',i),text,role:1})),
  ...t.answers.map((text,i)=>({file:talkClip(t.id,'reply',i),text,role:0})),
])
const conversation = dialogs.flatMap(d => d.lines.map((l,i) => ({
  file:fileName(d.lesson,i).slice(0,-4), text:l.text, role:i%2
})))
const [, , python, male, female]=process.argv
const readings=articles.flatMap(a=>a.paragraphs.map((text,i)=>({
  file:articleClip(a.id,i).slice(0,-4), text
})))
if(!male||!female)throw new Error('Provide Python, Thorsten and Kerstin paths. See README.')
for(const [i,model] of [male,female].entries()){
  const clips=[...(i===0?[...parts,...readings,...examples,...phrases]:[]),...[...updates,...presentations,...conversation].filter(c=>c.role===i)]
  const result = spawnSync(python, ['scripts/speech.py', model], {
    input: JSON.stringify(clips), stdio: ['pipe', 'inherit', 'inherit']
  })
  if(result.error)throw result.error
  if(result.status!==0)process.exit(result.status??1)
}
