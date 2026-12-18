import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { ReplyVoice, stopTutorVoice, voiceChunks, type VoiceMedia, type VoiceStatus } from '../src/tutorVoiceLogic'

test('voice requests preserve long answers and prefer complete German sentences and paragraphs',()=>{
  const first='Sie antwortete: „Das klappt!“'
  const next='Die Leitung gibt uns morgen Bescheid.'
  assert.deepEqual(voiceChunks('  '+first+' '+next,40),[first,next])
  assert.deepEqual(voiceChunks('Erster Abschnitt\nZweiter Abschnitt mit Beispielen',35),
    ['Erster Abschnitt','Zweiter Abschnitt mit Beispielen'])
  const long='Lies diesen langen Text in deinem eigenen Tempo. '.repeat(103)+'Das ist das Ende.'
  const parts=voiceChunks(long)
  assert.ok(parts.length>3)
  assert.ok(parts.every(s=>s.length<=1600&&s.endsWith('.')))
  assert.equal(parts.join(' '),long)
  assert.deepEqual(voiceChunks('  \n '),[])
})

test('long single sentences break at words and long tokens retain both halves of a surrogate pair',()=>{
  const text='noch einmal '.repeat(400).trim()
  assert.equal(voiceChunks(text).join(' '),text)
  const token='x'.repeat(1599)+'🙂'+'a'.repeat(1700)
  const parts=voiceChunks(token)
  assert.ok(parts.every(s=>s.length>0&&s.length<=1600))
  assert.equal(parts[0].length,1599)
  assert.equal(parts.join(''),token)
})

class Player{
  src=''
  playbackRate=1
  paused=false
  onended:(()=>void)|null=null
  onerror:(()=>void)|null=null
  play(){return Promise.resolve()}
  pause(){this.paused=true}
}

function setup(t:TestContext){
  const players:Player[]=[]
  const requests:{text:string;signal:AbortSignal}[]=[]
  const statuses:VoiceStatus[]=[]
  const voices:Partial<SpeechSynthesisVoice>[]=[]
  const lines:SpeechSynthesisUtterance[]=[]
  let cancelled=0
  const media:VoiceMedia={
    load:async(text,signal)=>{
      requests.push({text,signal})
      return new Blob(['wav'])
    },
    audio:()=>{
      const player=new Player()
      players.push(player)
      return player as unknown as HTMLAudioElement
    },
    speech:()=>({
      getVoices:()=>voices,
      speak:(line:SpeechSynthesisUtterance)=>lines.push(line),
      cancel:()=>{cancelled++},
    } as unknown as SpeechSynthesis),
    utterance:text=>({text} as SpeechSynthesisUtterance),
  }
  const voice=new ReplyVoice(s=>statuses.push(s),media)
  t.after(()=>voice.stop())
  return {voice,media,players,requests,statuses,voices,lines,cancelled:()=>cancelled}
}

test('playback is sequential, honors rate changes and releases each object URL exactly once',async t=>{
  const {voice,requests,players,statuses}=setup(t)
  const released=t.mock.method(URL,'revokeObjectURL')
  const first='Der erste Abschnitt. '.repeat(76).trim()
  const second='Der zweite Abschnitt ist hier besonders wichtig. '.repeat(7).trim()
  voice.setSpeed(.85)
  const reading=voice.read(first+' '+second)
  await setImmediate()
  assert.deepEqual(requests.map(r=>r.text),[first])
  assert.equal(players[0].playbackRate,.85)
  voice.setSpeed(1.15)
  assert.equal(players[0].playbackRate,1.15)
  const ended=players[0].onended!
  ended()
  await setImmediate()
  assert.deepEqual(requests.map(r=>r.text),[first,second])
  ended()
  assert.equal(players[1].playbackRate,1.15)
  assert.equal(players[1].paused,false)
  players[1].onended!()
  await reading
  assert.deepEqual(statuses,['playing','idle'])
  assert.deepEqual(released.mock.calls.map(c=>c.arguments[0]),players.map(p=>p.src))
})

test('a late response after stop or unmount cannot start audio or affect a new request',async t=>{
  const {voice,requests,players,statuses}=setup(t)
  const first=voice.read('Alt')
  voice.stop(false)
  const second=voice.read('Neu')
  await first
  assert.ok(requests[0].signal.aborted)
  assert.equal(players.length,1)
  assert.deepEqual(statuses,['playing','playing'])
  stopTutorVoice()
  await second
  assert.ok(requests[1].signal.aborted)
  assert.equal(players[0].paused,true)
  assert.deepEqual(statuses,['playing','playing','idle'])
})

test('switching replies stops the previous reader and disarms stale audio events',async t=>{
  const one=setup(t)
  const two=setup(t)
  const first=one.voice.read('Antwort')
  await setImmediate()
  const error=one.players[0].onerror!
  const second=two.voice.read('Korrektur')
  await first
  error()
  one.voice.stop()
  assert.ok(one.players[0].paused)
  assert.deepEqual(one.statuses,['playing','idle'])
  assert.deepEqual(two.statuses,['playing'])
  assert.equal(two.players[0].paused,false)
  two.players[0].onended!()
  await second
  assert.deepEqual(two.statuses,['playing','idle'])
})

test('missing audio never sends the text to a remote voice and a new manual attempt can succeed',async t=>{
  const {voice,media,voices,lines,statuses,players}=setup(t)
  voices.push({lang:'de-DE',localService:false},{lang:'en-US',localService:true})
  const load=media.load
  media.load=async()=>{throw Error('offline')}
  await voice.read('Erster Versuch')
  assert.deepEqual(statuses,['playing','failed'])
  assert.equal(lines.length,0)
  media.load=load
  const retry=voice.read('Zweiter Versuch')
  await setImmediate()
  players[0].onended!()
  await retry
  assert.deepEqual(statuses,['playing','failed','playing','idle'])
})

test('fallback speaks only unfinished content in short passages with a local German voice',async t=>{
  const {voice,voices,lines,cancelled,players,statuses}=setup(t)
  voices.push({lang:'de-DE',localService:false},{lang:'de-AT',localService:true})
  const first='x'.repeat(1600)
  const rest='Der letzte Absatz ist wichtig. '.repeat(13).trim()
  voice.setSpeed(.9)
  const reading=voice.read(first+' '+rest)
  await setImmediate()
  players[0].onended!()
  await setImmediate()
  players[1].onerror!()
  await setImmediate()
  assert.equal(lines[0].voice,voices[1])
  assert.equal(lines[0].rate,.9)
  for(let i=0;i<voiceChunks(rest,180).length;i++){
    lines[i].onend!(new Event('end') as SpeechSynthesisEvent)
    await setImmediate()
  }
  await reading
  assert.ok(lines.length>1)
  assert.equal(lines.map(line=>line.text).join(' '),rest)
  assert.equal(cancelled(),0)
  assert.deepEqual(statuses,['playing','idle'])
})

test('stopping a local voice prevents late speech events from queuing the rest of the text',async t=>{
  const {voice,media,voices,lines,cancelled,statuses}=setup(t)
  voices.push({lang:'de-DE',localService:true})
  media.load=async()=>{throw Error('offline')}
  const reading=voice.read('Weiter üben. '.repeat(80))
  await setImmediate()
  const ended=lines[0].onend!
  stopTutorVoice()
  ended.call(lines[0],new Event('end') as SpeechSynthesisEvent)
  await reading
  assert.equal(cancelled(),1)
  assert.equal(lines.length,1)
  assert.deepEqual(statuses,['playing','idle'])
})
