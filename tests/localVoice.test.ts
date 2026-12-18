import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { tutor, whisperDir, whisperReady } from '../local/tutor'

// Use in-memory HTTP streams and a stand-in for the local process. No microphone,
// network socket, model, Python or Codex command is needed to exercise the route.
const server = {address:()=>({address:'127.0.0.1',port:45123,family:'IPv4'})}
const host = '127.0.0.1:45123'
const headers = {host,origin:'http://'+host,'content-type':'application/json','x-sprachwerk':'1'}
const pcm = Buffer.alloc(8000).toString('base64')
const body = JSON.stringify({pcm})
const response = (text:string)=>Buffer.from(JSON.stringify({text}))
type Handler = ReturnType<typeof tutor>
type Options = {url?:string; method?:string; headers?:Record<string,string>; remote?:string}

async function post(handler:Handler,data:string|string[]=body,options:Options={}) {
  const req = Object.assign(Readable.from([data].flat().map(s=>Buffer.from(s))),{
    method:options.method??'POST',url:options.url??'/api/transcribe',socket:{remoteAddress:options.remote??'127.0.0.1'},
    headers:{...headers,...options.headers},complete:true,
  })
  const result = {status:0,body:'',headers:{} as Record<string,string>}
  const res = Object.assign(new EventEmitter(),{
    statusCode:200,
    setHeader(name:string,value:string){result.headers[name]=value},
    end(value=''){result.status=this.statusCode;result.body=value},
  })
  await handler(req as unknown as IncomingMessage,res as unknown as ServerResponse,()=>assert.fail('unexpected next()'))
  assert.equal(result.headers['Cache-Control'],'no-store')
  return result
}

test('model lookup is local and requires a Python command and all model files',()=>{
  assert.equal(whisperDir({}),join(process.cwd(),'.voice','whisper-small'))
  assert.equal(whisperDir({SPRACHWERK_WHISPER:'other-model'}),'other-model')
  assert.equal(whisperReady({}),false)
  assert.equal(whisperReady({SPRACHWERK_PYTHON:'python',SPRACHWERK_WHISPER:join(process.cwd(),'tests')}),false)
})

test('transcription uses the same intentional loopback JSON POST checks as the tutor',async()=>{
  let calls=0
  const handle=tutor(server,{},async()=>{calls++;return response('Hallo')})
  const invalid:Options[]=[
    {method:'GET'},{remote:'192.0.2.1'},{headers:{origin:'null'}},{headers:{host:'localhost:45123'}},
    {headers:{'content-type':'text/plain'}},{headers:{'x-sprachwerk':'0'}},
  ]
  for(const options of invalid){
    assert.equal((await post(handle,body,options)).status,403)
  }
  assert.equal((await post(handle,body,{url:'/api/transcribe?mode=chat'})).status,404)
  assert.equal(calls,0)
})

test('exact minimum and maximum audio pass unchanged as binary and only trimmed German text comes back',async()=>{
  for(const size of [8000,8002,46*32000]){
    const raw=Buffer.alloc(size)
    raw.writeInt16LE(-32768,0)
    raw.writeInt16LE(32767,size-2)
    const handle=tutor(server,{},async(bytes,signal)=>{
      assert.equal(signal.aborted,false)
      assert.deepEqual(bytes,raw)
      return Buffer.from(JSON.stringify({text:'  Grüße aus Köln!\n',debug:'private'}))
    })
    const input=JSON.stringify({pcm:raw.toString('base64')})
    const r=await post(handle,[input.slice(0,177),input.slice(177)])
    assert.equal(r.status,200)
    assert.equal(r.headers['Content-Type'],'application/json; charset=utf-8')
    assert.deepEqual(JSON.parse(r.body),{text:'Grüße aus Köln!'})
  }
})

test('invalid request shapes, noncanonical base64 and incomplete or out-of-range PCM never reach Python',async()=>{
  let calls=0
  const handle=tutor(server,{},async()=>{calls++;return response('Hallo')})
  const urlSafe=Buffer.alloc(8000,255).toString('base64url')
  const bad=[
    '',pcm.slice(0,-1),pcm.slice(0,-2)+'B=',pcm+'====',pcm+'    ',pcm+'!!!!',urlSafe+'=',
    ...[7998,8001,46*32000+2].map(n=>Buffer.alloc(n).toString('base64')),
  ]
  for(const data of [null,{},[],[pcm],{pcm:1},{pcm,model:'other'},{pcm,language:'de'},...bad.map(pcm=>({pcm}))]){
    const r=await post(handle,JSON.stringify(data))
    assert.equal(r.status,400)
    assert.equal(r.body,'')
  }
  assert.equal((await post(handle,'{')).status,400)
  assert.equal(calls,0)
})

test('body limits apply to announced and streamed bytes, with extra space only for /api/transcribe',async()=>{
  let calls=0
  const handle=tutor(server,{},async()=>{calls++;return response('Hallo')})
  for(const url of ['/api/voice','/api/tutor']){
    assert.equal((await post(handle,' '.repeat(72000),{url})).status,400)
    assert.equal((await post(handle,[' '.repeat(71999),'ä'],{url})).status,413)
  }
  assert.equal((await post(handle,body,{headers:{'content-length':'2000000'}})).status,413)
  assert.equal((await post(handle,[' '.repeat(1000000),' '.repeat(1000000)])).status,413)
  assert.equal(calls,0)
})

test('empty speech, missing configuration and invalid model output have distinct errors with no private details',async()=>{
  const outputs:[Buffer|undefined,number][]=[
    [undefined,503],[response(' \n '),422],[Buffer.from('not JSON'),502],[Buffer.from('{"text":2}'),502],
    [Buffer.concat([Buffer.from('{"text":"'),Buffer.of(255),Buffer.from('"}')]),502],
    [response('a'.repeat(3001)),502],[response(' '.repeat(25000)+'privat'),502],
  ]
  for(const [output,status] of outputs){
    const r=await post(tutor(server,{},async()=>output))
    assert.equal(r.status,status)
    assert.equal(r.body,'')
  }
  const text='ä'.repeat(3000)
  const r=await post(tutor(server,{},async()=>response(text)))
  assert.equal(r.status,200)
  assert.deepEqual(JSON.parse(r.body),{text})
})

test('transcription shares the single busy slot, including on failure, then allows a retry',async()=>{
  let calls=0
  const handle=tutor(server,{},async()=>{
    if(++calls===1)throw new Error('private')
    return response('Noch einmal')
  })
  const active=post(handle)
  const requests=['/api/transcribe','/api/tutor','/api/voice'].map(url=>post(handle,body,{url}))
  for(const result of await Promise.all(requests))assert.equal(result.status,429)
  const failed=await active
  assert.equal(failed.status,502)
  assert.equal(failed.body,'')
  assert.equal((await post(handle)).status,200)
  assert.equal(calls,2)
})

test('the request deadline aborts recognition and releases the busy slot',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  let calls=0
  const handle=tutor(server,{},async(_bytes,signal)=>{
    if(++calls>1)return response('Noch einmal')
    t.mock.timers.tick(90_000)
    signal.throwIfAborted()
    return response('Zu spät')
  })
  const late=await post(handle)
  assert.equal(late.status,504)
  assert.equal(late.body,'')
  assert.equal((await post(handle)).status,200)
})

test('disabled local services return 503 and each server uses its own speech configuration',async()=>{
  const disabled=tutor(server,{})
  assert.equal((await post(disabled)).status,503)
  assert.equal((await post(disabled,JSON.stringify({text:'Hallo'}),{url:'/api/voice'})).status,503)
  const enabled=tutor(server,{SPRACHWERK_WHISPER:'model'},async(_pcm,_signal,env)=>response(whisperDir(env)))
  assert.equal(JSON.parse((await post(enabled)).body).text,'model')
  assert.equal((await post(disabled)).status,503)
})
