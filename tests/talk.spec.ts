import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { talks } from '../src/content/talks'
import { localDay, storageKey, type State } from '../src/learning'

test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}})
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const mic=(page:Page)=>page.getByRole('checkbox',{name:'Mit Aufnahme'})
const state=(page:Page):Promise<State>=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),storageKey)
const cues=(page:Page)=>page.locator('.talk-notes textarea')
const title=(page:Page)=>page.locator('.talk-heading')
const first=talks[0]
const privateNote='Stühle – NUR FÜR MICH'
async function audit(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}
async function start(page:Page){
  await page.goto('./#vortrag/'+first.id)
  await cues(page).first().fill(privateNote)
  await button(page,'Zum Vortrag').click()
  await expect(title(page)).toBeFocused()
}
async function take(page:Page,speech=true,record=false){
  if(record)await mic(page).check()
  await button(page,speech?'Vortrag starten':'Antwort starten').click()
  const finish=button(page,'Beenden')
  await expect(finish).toBeVisible()
  await expect(button(page,speech?'Zur Rückfrage':'Zum Selbstcheck')).toBeDisabled()
  await expect(page.getByRole('combobox',{name:'Thema des Vortrags'})).toBeDisabled()
  if(record)await page.waitForTimeout(1450)
  await finish.click()
  await expect(button(page,'Wiederholen')).toBeVisible()
}
async function check(page:Page){
  const done=button(page,'Vortrag abschließen')
  await expect(done).toBeDisabled()
  for(let i=0;i<4;i++)await page.getByRole('radio',{name:i===1?'Noch üben':'Gelungen'}).nth(i).check()
  await done.click()
  await expect(title(page)).toHaveText('Vortrag abgeschlossen')
  await expect(page.locator('.feedback')).toContainText('Begründung')
}
async function hide(page:Page){
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
}
async function play(page:Page,name:string){
  const player=page.locator('audio[aria-label="'+name+'"]')
  await player.evaluate((a:HTMLAudioElement)=>a.play())
  await expect.poll(()=>player.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(.1)
  return player
}

test('plan and give a presentation on a phone, answer an audience question and save a self-assessment',async({page})=>{
  const calls:string[]=[]
  page.on('request',req=>{if(req.url().includes('/api/'))calls.push(req.url())})
  await page.setViewportSize({width:320,height:740})
  await page.goto('./#home')
  await page.getByRole('link',{name:/Kurzvortrag/}).click()
  await expect(page.getByRole('heading',{name:first.title})).toBeVisible()
  await expect(mic(page)).toHaveCount(0)
  await button(page,'Satzanfänge zeigen').click()
  await expect(page.getByText(first.starters[0])).toBeVisible()
  await cues(page).first().fill(privateNote)
  await audit(page)
  await page.reload()
  await expect(cues(page).first()).toHaveValue(privateNote)
  await button(page,'Zum Vortrag').press('Enter')
  await expect(page.getByText(privateNote)).toBeVisible()
  await expect(mic(page)).not.toBeChecked()
  await audit(page)
  await take(page)
  await button(page,'Zur Rückfrage').click()
  await expect(page.getByText(first.questions[0])).not.toBeVisible()
  const clip=await play(page,'Frage aus dem Publikum')
  await button(page,'Andere Rückfrage').click()
  await expect(clip).toHaveAttribute('src',/ask-1.mp3$/)
  await page.getByText('Frage lesen').click()
  await expect(page.getByText(first.questions[1])).toBeVisible()
  await play(page,'Frage aus dem Publikum')
  await take(page,false)
  expect(await clip.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true)
  await button(page,'Zum Selbstcheck').press('Enter')
  await page.getByText('Beispielvortrag anhören und lesen').click()
  const sample=await play(page,'Beispielvortrag')
  await page.getByText('Beispielantwort anhören und lesen').click()
  await play(page,'Beispielantwort')
  expect(await sample.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true)
  await expect(page.getByText(first.answers[1],{exact:true})).toBeVisible()
  await audit(page)
  await check(page)
  await audit(page)
  const s=await state(page)
  expect(s.days).toEqual({[localDay()]:1})
  expect(s.talks![first.id].last?.question).toBe(1)
  expect(s.talks![first.id].last?.marks).toEqual([true,false,true,true])
  if(process.env.STATIC_TEST)await expect(page.getByText(/KI-Tutor/)).toHaveCount(0)
  await page.goto('./#progress')
  await page.getByRole('link',{name:/Noch üben · Begründung/}).click()
  await expect(page).toHaveURL(/#vortrag\/platz$/)
  await expect(cues(page).first()).toHaveValue(privateNote)
  await button(page,'Zum Vortrag').click()
  await take(page)
  await button(page,'Zur Rückfrage').click()
  await expect(clip).toHaveAttribute('src',/ask-0.mp3$/)
  expect(calls).toEqual([])
})

test('timer stops at both limits, back-forward cache drops both attempts and returns to a usable stage',async({page})=>{
  await page.clock.install()
  await start(page)
  await button(page,'Vortrag starten').click()
  await page.clock.fastForward(121_000)
  await expect(page.getByText(/Zwei Minuten erreicht/)).toBeVisible()
  await page.clock.fastForward(60_000)
  await expect(page.getByRole('timer')).toContainText('3:00 / 3:00')
  await button(page,'Zur Rückfrage').click()
  await button(page,'Antwort starten').click()
  await page.clock.fastForward(46_000)
  await expect(page.getByRole('timer')).toContainText('0:45 / 0:45')
  await button(page,'Zum Selbstcheck').click()
  await hide(page)
  await expect(button(page,'Vortrag starten')).toBeVisible()
  await expect(button(page,'Zur Rückfrage')).toBeDisabled()
  expect((await state(page)).days).toEqual({})
})

test('an aborted or failed retry preserves private takes and both are discarded on leave',async({page})=>{
  const calls:string[]=[]
  page.on('request',req=>{if(req.url().includes('/api/'))calls.push(req.url())})
  await start(page)
  await take(page,true,true)
  const audio=await play(page,'Eigener Vortrag')
  const url=await audio.getAttribute('src')
  await button(page,'Wiedergabe pausieren').click()
  await button(page,'Wiederholen').click()
  await button(page,'Beenden').waitFor()
  await button(page,'Abbrechen').click()
  await expect(audio).toHaveAttribute('src',url!)
  await page.evaluate(()=>{
    const request=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia=async()=>{
      navigator.mediaDevices.getUserMedia=request
      throw new DOMException('Denied','NotAllowedError')
    }
  })
  await button(page,'Wiederholen').click()
  await expect(page.getByRole('alert')).toContainText('Kein Mikrofonzugriff')
  await expect(audio).toHaveAttribute('src',url!)
  await button(page,'Zur Rückfrage').click()
  await take(page,false,true)
  await button(page,'Zum Selbstcheck').click()
  const urls=await page.locator('.talk-compare audio[src^=blob]').evaluateAll(elements=>elements.map(e=>(e as HTMLAudioElement).src))
  expect(urls.length).toBe(2)
  await play(page,'Dein Vortrag im Vergleich')
  await hide(page)
  await expect(button(page,'Vortrag starten')).toBeVisible()
  await expect(page.locator('audio[src^=blob]')).toHaveCount(0)
  expect(await page.evaluate(async list=>Promise.all(list.map(url=>fetch(url).then(()=>false,()=>true))),urls)).toEqual([true,true])
  expect(calls).toEqual([])
  expect(JSON.stringify(await state(page))).not.toContain('blob:')
})

test('a late mic permission grant after navigating away closes the microphone',async({page})=>{
  await start(page)
  await page.evaluate(()=>{
    navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{
      window.addEventListener('late',()=>resolve({
        getTracks:()=>[{stop(){document.body.dataset.closed='yes'}}],
      } as unknown as MediaStream),{once:true})
    })
  })
  await mic(page).check()
  await button(page,'Vortrag starten').click()
  await expect(button(page,'Abbrechen')).toBeVisible()
  await page.goto('./#home')
  await expect(page.locator('.hero')).toBeVisible()
  await page.evaluate(()=>window.dispatchEvent(new Event('late')))
  await expect(page.locator('body')).toHaveAttribute('data-closed','yes')
})

test('transcribe the selected recording locally and review the edited text before a scoped tutor request',async({page})=>{
  test.skip(!!process.env.STATIC_TEST)
  const messages:{messages:{text:string}[]}[]=[]
  const clips:string[]=[]
  await page.route('**/api/**',r=>r.abort())
  await page.route('**/api/tutor',async r=>{
    messages.push(r.request().postDataJSON())
    await r.fulfill({json:{reply:'Warum brauchen wir Schutz vor der Sonne?',correction:'Wir könnten dort Bänke aufstellen.'}})
  })
  let respond:()=>void=()=>{}
  const wait=new Promise<void>(resolve=>{respond=resolve})
  await page.route('**/api/transcribe',async r=>{
    clips.push(r.request().postDataJSON().pcm)
    if(clips.length===1)await wait
    await r.fulfill({json:{text:'Wir könnten dort Stühle machen.'}})
  })
  await start(page)
  await take(page,true,true)
  await button(page,'Zur Rückfrage').click()
  await take(page,false)
  await button(page,'Zum Selbstcheck').click()
  await check(page)
  await expect(button(page,'Im KI-Tutor öffnen')).toBeVisible()
  expect(clips).toHaveLength(0)
  const field=page.getByRole('textbox',{name:'Vortrag als Text'})
  const convert=button(page,'Vortrag lokal umwandeln')
  if(await convert.count()){
    await convert.press('Enter')
    await expect.poll(()=>clips.length).toBe(1)
    await expect(button(page,'Erkennung abbrechen')).toBeFocused()
    await audit(page)
    await button(page,'Erkennung abbrechen').press('Enter')
    await expect(convert).toBeFocused()
    respond()
    await expect(field).toHaveValue('')
    await convert.click()
    await expect(field).toHaveValue('Wir könnten dort Stühle machen.')
    expect(clips.length).toBe(2)
    expect(Buffer.from(clips[1],'base64').length).toBeGreaterThan(30000)
  }
  await field.fill('Es fehlt ein Treffpunkt. Wir könnten dort Bänke machen.')
  await button(page,'Im KI-Tutor öffnen').click()
  const editor=page.getByRole('textbox',{name:'Deine Nachricht'})
  await expect(editor).toHaveValue(/Wir könnten dort Bänke machen/)
  expect(await editor.inputValue()).not.toContain(privateNote)
  expect(await editor.inputValue()).not.toContain(first.model)
  expect(messages).toEqual([])
  await button(page,'Senden').click()
  await expect(page.getByText('Warum brauchen wir Schutz vor der Sonne?')).toBeVisible()
  expect(messages).toHaveLength(1)
  expect(JSON.stringify(messages)).not.toMatch(/NUR FÜR MICH|Stühle machen|blob:|pcm/)
  await button(page,'Original und Korrektur lokal merken').click()
  await expect(button(page,'Im Korrekturheft')).toBeVisible()
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('sprachwerk.notebook.v1')!)[0].original)).toBe('Wir könnten dort Bänke machen.')
  await page.getByRole('link',{name:'Zurück zum Kurzvortrag'}).click()
  await expect(cues(page).first()).toHaveValue(privateNote)
  expect(JSON.stringify(await state(page))).not.toContain('Bänke machen')
  await page.goBack()
  await expect(editor).toHaveValue('')
})
