import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

test.skip(!!process.env.STATIC_TEST,'Speech interaction is only in the local tutor')
test.use({
  serviceWorkers:'block',
  launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']},
})

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const input=(page:Page)=>page.getByRole('textbox',{name:'Deine Nachricht'})
const localButton=(page:Page)=>button(page,'Lokal diktieren')
const toggle=(page:Page)=>page.getByRole('checkbox',{name:'Neue Antworten automatisch vorlesen'})

async function setup(page:Page){
  const messages:{messages:{text:string}[]}[]=[]
  const audio:string[]=[]
  const clips:number[]=[]
  let status=200
  let reply='Welche Lösung schlägst du vor?'
  await page.route('**/api/**',r=>r.abort())
  await page.route('**/api/voice',async route=>{
    audio.push(route.request().postDataJSON().text)
    await route.fulfill({contentType:'audio/mpeg',body:readFileSync('public/audio/azure-01-shadow-0.mp3')})
  })
  await page.route('**/api/transcribe',async route=>{
    const req=route.request()
    expect(new URL(req.url()).hostname).toBe('127.0.0.1')
    expect(req.headers()['x-sprachwerk']).toBe('1')
    const body=req.postDataJSON()
    expect(Object.keys(body)).toEqual(['pcm'])
    const clip=Buffer.from(body.pcm,'base64')
    expect(clip.length%2).toBe(0)
    expect(clip.length).toBeGreaterThanOrEqual(8000)
    clips.push(clip.length)
    await route.fulfill({status,json:{text:'Wir rollen die Änderung zurück.'}})
  })
  await page.route('**/api/tutor',async route=>{
    messages.push(route.request().postDataJSON())
    await route.fulfill({json:{reply,correction:'',explanation:''}})
  })
  // Install a browser-service double even on machines that have Whisper.
  // No test may connect to an OS or third-party speech service.
  await page.addInitScript(()=>{
    class Recognition {
      onresult!:(e:unknown)=>void
      onend!:()=>void
      start(){
        document.body.dataset.browser='start'
        this.onresult({results:[[{transcript:'Aus dem Browser.'}]]})
        window.addEventListener('simulate-end',()=>this.onend(),{once:true})
      }
      abort(){this.onend()}
    }
    Object.assign(window,{SpeechRecognition:Recognition,webkitSpeechRecognition:Recognition})
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){
      document.body.dataset.rate=String(this.playbackRate)
      return play.call(this)
    }
  })
  await page.goto('./#tutor')
  await expect(input(page)).toBeVisible()
  return {clips,audio,messages,reply:(text:string)=>{reply=text},status:(value:number)=>{status=value}}
}

async function start(page:Page){
  await localButton(page).click()
  await expect(button(page,'In Text umwandeln')).toBeFocused()
}

async function convert(page:Page){
  await start(page)
  // Exercise an actual MediaRecorder and OfflineAudioContext with fake input.
  await page.waitForTimeout(700)
  await button(page,'In Text umwandeln').click()
}

test('dictation appends, supports undo and sends only the edited draft',async({page})=>{
  const {messages,clips}=await setup(page)
  test.skip(!await localButton(page).count(),'Local model not configured')
  await page.setViewportSize({width:320,height:680})
  const field=input(page)
  await field.fill('Mein Vorschlag:')
  await start(page)
  await expect(button(page,'Senden')).toBeDisabled()
  await expect(field).toBeDisabled()
  await expect(button(page,'Vorschlag einsetzen')).toBeDisabled()
  await expect(page.getByRole('combobox',{name:'Modus'})).toBeDisabled()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.keyboard.press('Escape')
  await expect(field).toHaveValue('Mein Vorschlag:')
  expect(clips).toHaveLength(0)
  await expect(localButton(page)).toBeFocused()
  expect(await localButton(page).evaluate(el=>el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',repeat:true,cancelable:true,bubbles:true})))).toBe(false)
  await convert(page)
  await expect(field).toHaveValue('Mein Vorschlag: Wir rollen die Änderung zurück.')
  await expect(field).toBeFocused()
  expect(await field.evaluate((el:HTMLTextAreaElement)=>el.selectionStart===el.value.length&&el.selectionEnd===el.value.length)).toBe(true)
  await field.dispatchEvent('keydown',{key:'Enter',repeat:true})
  expect(messages).toHaveLength(0)
  await start(page)
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
  await button(page,'Diktat rückgängig').click()
  await expect(field).toHaveValue('Mein Vorschlag:')
  await convert(page)
  await expect(field).toHaveValue('Mein Vorschlag: Wir rollen die Änderung zurück.')
  expect(clips).toHaveLength(2)
  expect(messages).toHaveLength(0)
  expect(await page.evaluate(()=>document.body.dataset.browser)).toBeUndefined()
  await field.fill('Mein Vorschlag: Wir rollen die Änderung heute zurück.')
  await expect(button(page,'Diktat rückgängig')).toHaveCount(0)
  await button(page,'Senden').click()
  await expect(page.getByText('Welche Lösung schlägst du vor?')).toBeVisible()
  expect(messages).toHaveLength(1)
  expect(messages[0].messages).toEqual([{role:'user',text:'Mein Vorschlag: Wir rollen die Änderung heute zurück.'}])
  expect(messages[0]).not.toHaveProperty('pcm')
})

test('silent or oversized dictation keeps typed work and never initiates browser recognition',async({page})=>{
  const {messages,status}=await setup(page)
  test.skip(!await localButton(page).count(),'Local model not configured')
  await input(page).fill('x'.repeat(7990))
  status(422)
  await convert(page)
  await expect(page.getByRole('alert')).toContainText('Keine Sprache erkannt')
  await expect(localButton(page)).toBeFocused()
  await expect(input(page)).toHaveValue('x'.repeat(7990))
  status(200)
  await convert(page)
  const overflow=page.getByRole('textbox',{name:'Erkanntes Diktat'})
  await expect(overflow).toBeFocused()
  await expect(overflow).toHaveValue('Wir rollen die Änderung zurück.')
  await expect(localButton(page)).toBeDisabled()
  await expect(input(page)).toHaveValue('x'.repeat(7990))
  await button(page,'Diktat verwerfen').click()
  await expect(localButton(page)).toBeEnabled()
  await page.evaluate(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}
  })
  await localButton(page).click()
  await expect(page.getByRole('alert')).toContainText('Kein Mikrofonzugriff')
  await expect(input(page)).toHaveValue('x'.repeat(7990))
  expect(messages).toHaveLength(0)
  expect(await page.evaluate(()=>document.body.dataset.browser)).toBeUndefined()
})

test('overflow words survive a failed send and a retry until explicitly discarded',async({page})=>{
  const {messages}=await setup(page)
  test.skip(!await localButton(page).count(),'Local model not configured')
  await input(page).fill('x'.repeat(7990))
  await convert(page)
  const overflow=page.getByRole('textbox',{name:'Erkanntes Diktat'})
  await expect(overflow).toBeFocused()
  await page.route('**/api/tutor',r=>r.fulfill({status:502}),{times:1})
  await button(page,'Senden').click()
  await expect(page.getByText(/Keine Antwort von Codex/)).toBeVisible()
  await expect(input(page)).toHaveValue('x'.repeat(7990))
  await expect(overflow).toHaveValue('Wir rollen die Änderung zurück.')
  await button(page,'Senden').click()
  await expect(page.locator('.assistant')).toBeVisible()
  expect(messages[0].messages).toEqual([{role:'user',text:'x'.repeat(7990)}])
  await expect(overflow).toHaveValue('Wir rollen die Änderung zurück.')
  page.once('dialog',d=>d.dismiss())
  await page.getByRole('combobox',{name:'Modus'}).selectOption('mission')
  await expect(overflow).toHaveValue('Wir rollen die Änderung zurück.')
  await button(page,'Diktat verwerfen').click()
  await expect(overflow).toHaveCount(0)
})

test('holding Enter through cancellation never submits a restored draft again',async({page})=>{
  const {messages}=await setup(page)
  let calls=0
  await page.route('**/api/tutor',async r=>{
    calls++
    if(calls===1)return
    await r.fallback()
  })
  const field=input(page)
  await field.fill('Ein Test für den Abbruch.')
  const send=button(page,'Senden')
  await send.focus()
  await page.keyboard.down('Enter')
  const cancel=button(page,'Antwort abbrechen')
  await expect(cancel).toBeVisible()
  await expect.poll(()=>calls).toBe(1)
  await expect(cancel).toBeFocused()
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(cancel).toBeVisible()
  await page.keyboard.down('Enter')
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('Ein Test für den Abbruch.')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(send).toBeEnabled()
  await expect(field).toHaveValue('Ein Test für den Abbruch.')
  expect(calls).toBe(1)
  expect(messages).toHaveLength(0)
})

test('a pointer cancel restores the draft with no second request or submission',async({page})=>{
  const {messages}=await setup(page)
  let calls=0
  await page.route('**/api/tutor',async r=>{
    if(++calls>1)await r.fallback()
  })
  const field=input(page)
  await field.fill('Das ist ein Entwurf.')
  await button(page,'Senden').click()
  await expect.poll(()=>calls).toBe(1)
  await button(page,'Antwort abbrechen').click()
  await expect(field).toHaveValue('Das ist ein Entwurf.')
  await expect(field).toBeFocused()
  await expect(button(page,'Senden')).toBeEnabled()
  expect(calls).toBe(1)
  expect(messages).toHaveLength(0)
})

test('new reply playback is opt-in and follows the requested speed, stops and stays off after reload',async({page})=>{
  const {audio,reply}=await setup(page)
  await input(page).fill('Ich brauche einen Vorschlag.')
  await input(page).press('Enter')
  await expect(button(page,'Vorlesen')).toBeVisible()
  await expect(input(page)).toBeFocused()
  expect(audio).toHaveLength(0)
  await toggle(page).check()
  await page.getByRole('combobox',{name:'Sprechtempo'}).selectOption('0.75')
  expect(audio).toHaveLength(0)
  await input(page).fill('Gib mir ein Beispiel.')
  await button(page,'Senden').click()
  await expect(page.locator('body')).toHaveAttribute('data-rate','0.75')
  expect(audio).toEqual(['Welche Lösung schlägst du vor?'])
  if(await localButton(page).count()){
    await start(page)
    await expect(button(page,'Stopp')).toHaveCount(0)
    await page.keyboard.press('Escape')
  }else await button(page,'Stopp').click()
  await expect(button(page,'Vorlesen')).toHaveCount(2)
  await toggle(page).uncheck()
  await page.setViewportSize({width:360,height:720})
  reply('Hier ist die ausführliche Antwort. ' + 'Ein weiterer Satz. '.repeat(120))
  await input(page).fill('Warum?')
  await button(page,'Senden').click()
  const item=page.getByRole('group',{name:'Tutor',exact:true}).last()
  await expect(item).toContainText('Hier ist die ausführliche Antwort.')
  await expect.poll(()=>item.evaluate(el=>Math.abs(el.getBoundingClientRect().top-el.parentElement!.getBoundingClientRect().top))).toBeLessThan(8)
  await page.reload()
  await expect(button(page,'Vorlesen')).toHaveCount(3)
  await expect(toggle(page)).not.toBeChecked()
  expect(audio).toHaveLength(1)
})

test('on installations with browser dictation, cancellation discards partial results and the warning persists',async({page})=>{
  const {messages,clips}=await setup(page)
  const browser=button(page,'Browser-Diktat')
  test.skip(!await browser.count(),'Local recognition configured')
  await input(page).fill('Erster Satz.')
  await browser.click()
  await expect(button(page,'Diktat abbrechen')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(input(page)).toHaveValue('Erster Satz.')
  await browser.click()
  await page.evaluate(()=>window.dispatchEvent(new Event('simulate-end')))
  await expect(input(page)).toHaveValue('Erster Satz. Aus dem Browser.')
  await expect(input(page)).toBeFocused()
  await expect(browser).toHaveAccessibleDescription(/online verarbeiten/)
  expect(messages).toHaveLength(0)
  expect(clips).toHaveLength(0)
})
