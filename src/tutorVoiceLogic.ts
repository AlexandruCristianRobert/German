// The local voice route limits the JSON text field by UTF-16 length.
export function voiceChunks(text:string,limit=1600){
  if(!Number.isInteger(limit)||limit<2||limit>1600)throw new RangeError('voice chunk size')
  const chunks:string[]=[]
  let rest=text.trim()
  while(rest.length>limit){
    const sample=rest.slice(0,limit+1)
    let cut=0
    for(const boundary of sample.matchAll(/[.?!…][“”’'»«")\]]*(?=\s)|\n/gu)){
      cut=boundary.index+boundary[0].length
    }
    if(!cut)cut=sample.search(/\s(?=\S*$)/u)
    if(cut<1)cut=limit-Number(/[\uD800-\uDBFF]/.test(rest[limit-1]))
    chunks.push(rest.slice(0,cut).trimEnd())
    rest=rest.slice(cut).trimStart()
  }
  if(rest)chunks.push(rest)
  return chunks
}

export type VoiceStatus='idle'|'playing'|'failed'
export type VoiceMedia={
  load:(text:string,signal:AbortSignal)=>Promise<Blob>
  audio:()=>HTMLAudioElement
  speech:()=>SpeechSynthesis|undefined
  utterance:(text:string)=>SpeechSynthesisUtterance
}

const browserMedia:VoiceMedia={
  async load(text,signal){
    const response=await fetch('./api/voice',{
      method:'POST',signal,mode:'same-origin',redirect:'error',cache:'no-store',
      headers:{'Content-Type':'application/json','X-Sprachwerk':'1'},
      body:JSON.stringify({text}),
    })
    if(!response.ok)throw Error('voice')
    return response.blob()
  },
  audio:()=>new Audio(),
  speech:()=>window.speechSynthesis,
  utterance:text=>new SpeechSynthesisUtterance(text),
}

let active:ReplyVoice|undefined
export function stopTutorVoice(){active?.stop()}

export class ReplyVoice{
  private control?:AbortController
  private player?:HTMLAudioElement
  private interrupt?:()=>void
  private speed=1
  constructor(private update:(status:VoiceStatus)=>void,private media=browserMedia){}

  setSpeed(rate:number){
    this.speed=Number.isFinite(rate)?Math.max(.25,Math.min(4,rate)):1
    if(this.player)this.player.playbackRate=this.speed
  }

  stop(notify=true){
    if(active!==this)return
    active=undefined
    this.control?.abort()
    this.interrupt?.()
    if(notify)this.update('idle')
  }

  // An old end/error event or play() rejection must never close a newer clip.
  private wait(begin:(end:()=>void,fail:()=>void)=>void,release:(ok:boolean)=>void){
    return new Promise<void>((resolve,reject)=>{
      const finish=(ok:boolean)=>{
        if(this.interrupt!==fail)return
        this.interrupt=undefined
        release(ok)
        if(ok)resolve()
        else reject(Error('playback'))
      }
      const fail=()=>finish(false)
      this.interrupt=fail
      try{begin(()=>finish(true),fail)}catch{fail()}
    })
  }

  private play(blob:Blob){
    const audio=this.media.audio()
    const url=URL.createObjectURL(blob)
    this.player=audio
    return this.wait((end,fail)=>{
      audio.onended=end
      audio.onerror=fail
      audio.src=url
      audio.playbackRate=this.speed
      audio.play().catch(fail)
    },()=>{
      this.player=undefined
      audio.onended=null
      audio.onerror=null
      audio.pause()
      URL.revokeObjectURL(url)
    })
  }

  private async local(text:string,signal:AbortSignal){
    const speech=this.media.speech()
    const voice=speech?.getVoices().find(v=>v.localService&&/^de(?:[-_]|$)/i.test(v.lang))
    if(!speech||!voice)throw Error('No local German voice')
    // Keep individual browser utterances short, including for long corrections.
    for(const part of voiceChunks(text,180)){
      if(signal.aborted)return
      const line=this.media.utterance(part)
      line.lang=voice.lang
      line.voice=voice
      line.rate=this.speed
      await this.wait((end,fail)=>{
        line.onend=end
        line.onerror=fail
        speech.speak(line)
      },ok=>{
        line.onend=null
        line.onerror=null
        if(!ok)speech.cancel()
      })
    }
  }

  async read(text:string){
    if(!text.trim())return
    stopTutorVoice()
    active=this
    const {signal}=this.control=new AbortController()
    this.update('playing')
    let fallback=false
    try{
      for(const chunk of voiceChunks(text)){
        if(signal.aborted)return
        if(!fallback){
          try{
            const blob=await this.media.load(chunk,signal)
            if(signal.aborted)return
            await this.play(blob)
            continue
          }catch{
            if(signal.aborted)return
            fallback=true
          }
        }
        await this.local(chunk,signal)
      }
      if(!signal.aborted)this.stop()
    }catch{
      if(signal.aborted)return
      this.stop(false)
      this.update('failed')
    }
  }
}
