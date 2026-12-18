import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'

await writeFile('dist/sql-js-license.txt',await readFile('node_modules/sql.js/LICENSE'))
await writeFile('dist/yaml-license.txt',await readFile('node_modules/yaml/LICENSE'))

await writeFile('dist/quickjs-license.txt',await readFile('node_modules/@jitl/quickjs-wasmfile-release-sync/LICENSE'))

const app = []
const voice = {}
const hash = createHash('sha256')
const list = (await readdir('dist',{recursive:true,withFileTypes:true})).filter(f=>f.isFile())
for(const file of list) {
  const name = (file.parentPath+'/'+file.name).replaceAll('\\','/').replace(/^dist\//,'')
  if(name==='sw.js')continue
  if(/(^|\/)\./.test(name)||!(/\.(css|js|mp3|svg|txt|woff2|webmanifest|wasm|html|png)$/.test(name))){
    throw Error('Unexpected public file '+name)
  }
  const data = await readFile('dist/'+name)
  if (name.endsWith('.mp3')) {
    if(data.length<512)throw Error('Empty sound '+name)
    voice[name]=createHash('sha256').update(data).digest('hex').slice(0,16)
    continue
  }
  if(/\.(js|css|html|txt|svg|webmanifest)$/.test(name)&&/\/api\/(tutor|voice|transcribe|assessment)|SPRACHWERK_(PYTHON|VOICE|WHISPER)|Lokal diktieren|Lokal erkennen|Erkannter Wortlaut|Browser-Diktat|--ignore-user-config|Freies Gespräch zu deinen Themen|Auswertung anfordern|Mit Gesprächszielen üben|sprachwerk.chat.mission|sprachwerk\.notebook\.v1|Deine ursprüngliche Nachricht/.test(data.toString()))throw Error('Local-only code in production')
  hash.update(name).update(data)
  app.push(name)
}
const version=hash.digest('hex').slice(0,16)
const worker=await readFile('scripts/worker.js','utf8')
await writeFile('dist/sw.js', 'const version='+JSON.stringify(version)+', assets='+JSON.stringify(app)+', audio='+JSON.stringify(voice)+';\n'+worker)
console.log('Offline manifest includes '+app.length+' core files and '+Object.keys(voice).length+' audio clips. No tutor endpoint in the public bundle.')
