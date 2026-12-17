import { lessons } from '../src/content/index'
import { spawnSync } from 'node:child_process'
const parts = lessons.flatMap(l => [
  ['listening', l.listening], ['reading', l.reading], ['speaking', l.speaking.model],
  ...l.words.map((w,i) => ['word-' + i, w.de])
].map(([key,text]) => ({file: l.id + '-' + key, text})))
const result = spawnSync(process.argv[2] || 'python', ['scripts/speech.py', process.argv[3]], {
  input: JSON.stringify(parts), stdio: ['pipe', 'inherit', 'inherit']
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
