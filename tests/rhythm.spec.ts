import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const btn=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const panel=(page:Page)=>page.locator('.timing-panel:visible')
const own=(page:Page)=>panel(page).getByRole('group',{name:'Deine Stimme',exact:true})
const reference=(page:Page)=>panel(page).getByRole('group',{name:'Vorbild',exact:true})

async function capture(page:Page){
  await btn(page,'Aufnehmen').click()
  await btn(page,'Aufnahme stoppen').click()
  await btn(page,'Aufnahme auswerten').click()
  await expect(own(page)).toBeVisible()
}
async function audit(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const audit=await new AxeBuilder({page}).include('main').analyze()
  expect(audit.violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}

// Supply a known recording instead of accessing any real microphone. Keep
// decoding and playback real. There is a 600 ms quiet gap between two sounds.
async function useSamples(page:Page,silent=false){
  await page.addInitScript(silence=>{
    const rate=16000, frames=rate*3, pcm=frames*2
    const data=new ArrayBuffer(44+pcm), view=new DataView(data)
    function label(index:number,text:string){
      for(const [i,c] of [...text].entries())view.setUint8(index+i,c.charCodeAt(0))
    }
    label(0,'RIFF')
    view.setUint32(4,36+pcm,true)
    label(8,'WAVEfmt ')
    view.setUint32(16,16,true)
    view.setUint16(20,1,true)
    view.setUint16(22,1,true)
    view.setUint32(24,rate,true)
    view.setUint32(28,rate*2,true)
    view.setUint16(32,2,true)
    view.setUint16(34,16,true)
    label(36,'data')
    view.setUint32(40,pcm,true)
    for(let i=0;!silence&&i<frames;i++){
      const s=i/rate
      if(s>=.2&&s<1||s>=1.6&&s<2.8)view.setInt16(44+2*i,3100*Math.sin(2*Math.PI*180*s),true)
    }
    const example=new Blob([data],{type:'audio/wav'})
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>({getTracks:()=>[]})}})
    Object.defineProperty(window,'MediaRecorder',{value:class{
      state='inactive'
      mimeType='audio/wav'
      onstart=()=>{}
      ondataavailable=(_e:{data:Blob})=>{}
      onstop=()=>{}
      start(){this.state='recording';this.onstart()}
      stop(){this.state='inactive';this.ondataavailable({data:example});this.onstop()}
    }})
  },silent)
}

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:780})
})

test('private pause timeline, accessible region replay and cleanup also work on the installed public app',async({page,context})=>{
  const posts:string[]=[]
  await useSamples(page)
  page.on('request',req=>{if(req.method()==='POST')posts.push(req.url())})
  await page.goto('./#shadow/alltag-01')
  if(process.env.STATIC_TEST){
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true)
    await page.evaluate(async()=>{await (await fetch('./audio/alltag-01-shadow-0.mp3')).arrayBuffer()})
    await context.setOffline(true)
    await page.reload()
  }
  await capture(page)
  await expect(own(page)).toContainText('2,6 s · 1 Pause')
  await expect(reference(page)).toBeVisible()
  await expect(own(page).locator('svg.timing-wave')).toHaveCount(1)
  await own(page).getByText('Pausen im Zusammenhang').press('Enter')
  await own(page).getByRole('button',{name:/Pause 1 ab 1,0 s/}).press('Enter')
  await expect(btn(page,'Deine Stimme stoppen')).toBeVisible()
  await btn(page,'Vorbild abspielen').click()
  await expect(btn(page,'Vorbild stoppen')).toBeVisible()
  await expect(btn(page,'Deine Stimme · Auswahl anhören')).toBeVisible()
  await btn(page,'Vorbild stoppen').click()
  await own(page).getByRole('button',{name:'Ausschnitt wählen'}).click()
  const beginning=page.getByRole('slider',{name:'Deine Stimme · Anfang'})
  await beginning.press('Home')
  await expect(beginning).toHaveValue('0')
  await beginning.press('ArrowRight')
  await expect(beginning).toHaveValue('0.01')
  await own(page).getByRole('button',{name:'Randstille kürzen'}).click()
  await expect(beginning).toHaveValue('0.12')
  await audit(page)
  if(process.env.STATIC_TEST)await expect(btn(page,'Lokal erkennen')).toHaveCount(0)
  await btn(page,'Deine Stimme · Auswahl anhören').click()
  await expect(btn(page,'Deine Stimme stoppen')).toBeVisible()
  await page.locator('.shadow-line').nth(1).click()
  await expect(panel(page)).toHaveCount(0)
  await page.locator('.shadow-line').nth(0).click()
  await expect(own(page)).toBeVisible()
  await btn(page,'Aufnahme verwerfen').click()
  await expect(panel(page)).toHaveCount(0)
  expect(posts).toEqual([])
})

test('an almost silent take has no speech estimate and replacing it clears the comparison',async({page})=>{
  await useSamples(page,true)
  await page.goto('./#shadow/azure-01')
  await capture(page)
  await expect(own(page)).toContainText('zu kurz oder zu leise')
  await expect(own(page).locator('svg.timing-wave')).toHaveCount(0)
  await expect(panel(page).locator('.timing-tip')).toHaveCount(0)
  await btn(page,'Neu aufnehmen').click()
  await expect(panel(page)).toHaveCount(0)
  await btn(page,'Aufnahme stoppen').click()
  await expect(btn(page,'Aufnahme auswerten')).toHaveAttribute('aria-expanded','false')
})

test('local transcript follows explicit action and target visibility, with no persistence or automatic tutor request',async({page})=>{
  test.skip(!!process.env.STATIC_TEST)
  await useSamples(page)
  const captured:string[]=[]
  const transcript='Sag mal, wohnst du schon länger dort?'
  await page.route('**/api/**',route=>{
    captured.push(new URL(route.request().url()).pathname)
    return route.fulfill({json:{text:transcript}})
  })
  await page.goto('./#shadow/alltag-01')
  await btn(page,'Text ausblenden').click()
  await capture(page)
  await page.getByText('Lade die Spracherkennung …').waitFor({state:'hidden'})
  test.skip(!await btn(page,'Lokal erkennen').count(),'Requires the local speech model')
  expect(captured).toEqual([])
  await btn(page,'Lokal erkennen').press('Enter')
  await expect(panel(page)).toContainText(transcript)
  await expect(panel(page)).not.toContainText('Zum Nachhören')
  await expect(panel(page).locator('dd')).toHaveCount(0)
  await btn(page,'Text zeigen').click()
  await expect(panel(page)).toContainText('Zum Nachhören')
  await expect(panel(page).locator('dd').first()).toHaveText('hier')
  await audit(page)
  await btn(page,'Text ausblenden').click()
  await expect(panel(page).locator('dd')).toHaveCount(0)
  await btn(page,'Text verwerfen').click()
  await expect(panel(page)).not.toContainText(transcript)
  expect(captured).toEqual(['/api/transcribe'])
  expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toContain(transcript)
})

test('dialogue recording never reveals the example and only an explicit action can insert recognized words',async({page})=>{
  const requests:string[]=[]
  await useSamples(page)
  const transcript='Ich möchte kurz mit dir über den Warenkorb sprechen.'
  await page.route('**/api/**',r=>r.fulfill({json:{text:transcript}}))
  page.on('request',r=>{if(r.url().includes('/api/')||r.url().includes('code-01-dialog-0.mp3'))requests.push(new URL(r.url()).pathname)})
  await page.goto('./#dialog/code-01/a')
  await capture(page)
  await expect(reference(page)).toHaveCount(0)
  expect(requests).toEqual([])
  await page.getByText('Lade die Spracherkennung …').waitFor({state:'hidden'})
  if(!process.env.STATIC_TEST&&await btn(page,'Lokal erkennen').count()){
    const text=page.getByRole('textbox',{name:'Oder schreib deine Antwort'})
    await text.fill('Mein alter Entwurf.')
    await btn(page,'Lokal erkennen').click()
    await expect(panel(page)).toContainText(transcript)
    await expect(text).toHaveValue('Mein alter Entwurf.')
    page.once('dialog',d=>d.dismiss())
    await btn(page,'Als Antwort übernehmen').click()
    await expect(text).toHaveValue('Mein alter Entwurf.')
    page.once('dialog',d=>d.accept())
    await btn(page,'Als Antwort übernehmen').click()
    await expect(text).toHaveValue(transcript)
    await expect(text).toBeFocused()
    expect(requests).toEqual(['/api/transcribe'])
  }
  await own(page).getByRole('button',{name:'Ausschnitt wählen'}).click()
  const beginning=page.getByRole('slider',{name:'Deine Stimme · Anfang'})
  await beginning.press('ArrowRight')
  await btn(page,'Mit Beispiel vergleichen').click()
  await expect(reference(page)).toBeVisible()
  await expect(beginning).toHaveValue('0.01')
  await expect(btn(page,'Als Antwort übernehmen')).toHaveCount(0)
  await expect(panel(page)).not.toContainText('Zum Nachhören')
  await btn(page,'Ziel erreicht').click()
  await expect(panel(page)).toHaveCount(0)
  expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toContain(transcript)
})

test('cancelling a new take preserves the last excerpt and keyboard focus',async({page})=>{
  await useSamples(page)
  await page.goto('./#shadow/code-01')
  await capture(page)
  await own(page).getByRole('button',{name:'Ausschnitt wählen'}).click()
  const beginning=page.getByRole('slider',{name:'Deine Stimme · Anfang'})
  await beginning.press('ArrowRight')
  await page.evaluate(()=>{
    navigator.mediaDevices.getUserMedia=()=>new Promise(()=>{})
  })
  await btn(page,'Neu aufnehmen').press('Enter')
  await expect(panel(page)).toHaveCount(0)
  await btn(page,'Anfrage abbrechen').press('Enter')
  await expect(btn(page,'Eigene Aufnahme anhören')).toBeFocused()
  await expect(beginning).toHaveValue('0.01')
})

test('a late local transcript cannot restore abandoned speech or enter a new recording',async({page})=>{
  test.skip(!!process.env.STATIC_TEST)
  await useSamples(page)
  let finish!:()=>void
  const hold=new Promise<void>(resolve=>{finish=resolve})
  let calls=0
  await page.route('**/api/**',async route=>{
    const current=++calls
    if(current===1)await hold
    await route.fulfill({json:{text:current===1?'Verworfenes Ergebnis':'Neuer Versuch'}})
  })
  await page.goto('./#shadow/code-01')
  await capture(page)
  await page.getByText('Lade die Spracherkennung …').waitFor({state:'hidden'})
  test.skip(!await btn(page,'Lokal erkennen').count(),'Requires the local speech model')
  await btn(page,'Lokal erkennen').focus()
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect.poll(()=>calls).toBe(1)
  await expect(btn(page,'Erkennung abbrechen')).toBeFocused()
  await btn(page,'Aufnahme verwerfen').click()
  await capture(page)
  await btn(page,'Lokal erkennen').click()
  await expect(panel(page)).toContainText('Neuer Versuch')
  finish()
  await expect.poll(()=>calls).toBe(2)
  await expect(panel(page)).not.toContainText('Verworfenes Ergebnis')
})

test('unavailable optional analysis leaves the recording and written reply intact',async({page})=>{
  test.skip(!!process.env.STATIC_TEST,'Static app precaches the chunks')
  await useSamples(page)
  await page.route('**/src/RhythmPanel.tsx*',route=>route.abort())
  await page.goto('./#dialog/code-01/a')
  const message=page.getByRole('textbox',{name:'Oder schreib deine Antwort'})
  await message.fill('Ich frage morgen noch einmal nach.')
  await btn(page,'Aufnehmen').click()
  await btn(page,'Aufnahme stoppen').click()
  await btn(page,'Aufnahme auswerten').click()
  await expect(page.getByRole('alert')).toContainText('weiter anhören')
  await expect(message).toHaveValue('Ich frage morgen noch einmal nach.')
  await btn(page,'Eigene Aufnahme anhören').click()
  await expect(btn(page,'Wiedergabe stoppen')).toBeVisible()
})
