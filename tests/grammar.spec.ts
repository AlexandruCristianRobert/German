import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { initial, localDay, storageKey, type State } from '../src/learning'
import { findGrammar } from '../src/content/grammar'
import { corrected, creditGrammar, tutorExercise } from '../src/grammarLogic'

const task=(id:string)=>findGrammar(id)!
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const field=(page:Page)=>page.getByRole('textbox')
const saved=(page:Page):Promise<State>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),storageKey)

async function accessible(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}

async function enter(page:Page,value:string){
  await field(page).fill(value)
  await field(page).press('Enter')
}

async function solve(page:Page,id:string){
  const g=task(id)
  await button(page,g.parts[g.wrong]).click()
  await enter(page,g.fix[0])
  await button(page,'Regel anwenden').click()
  await enter(page,g.answer[0])
  await expect(page.getByText('3 von 3 Schritten auf Anhieb')).toBeVisible()
}

test('error hunt on a phone, precise capitalization feedback, hints and a second attempt without duplicate credit',async({page})=>{
  await page.setViewportSize({width:320,height:760})
  await page.goto('./#home')
  await page.getByRole('link',{name:/Fehlersuche/}).click()
  await page.getByRole('navigation',{name:'Lernpfad wählen'}).getByRole('link',{name:'Alltag'}).click()
  await expect(page.getByText('0 von 16 geübt · 0 fällig')).toBeVisible()
  await page.locator('summary').filter({hasText:'Adjektivendungen'}).press('Enter')
  await accessible(page)
  const id='alltag-endung-1'
  await page.getByRole('link',{name:new RegExp(task(id).title)}).click()
  await expect(page.getByRole('heading',{name:task(id).title})).toBeVisible()
  await button(page,'brauchten wir').press('Enter')
  await expect(page.getByRole('status')).toContainText('passt hier')
  await button(page,'Warmen').press('Enter')
  await expect(field(page)).toBeFocused()
  await expect.poll(()=>button(page,'Korrektur prüfen').evaluate(b=>
    b.getBoundingClientRect().bottom<=document.querySelector('.main-nav')!.getBoundingClientRect().top)).toBe(true)
  await enter(page,'warmes')
  await expect(page.getByRole('alert')).toContainText('Groß- und Kleinschreibung')
  await accessible(page)
  await enter(page,'Warmes')
  await expect(page.getByRole('heading',{name:'Warum passt das?'})).toBeFocused()
  await expect(page.locator('.grammar-example')).toContainText(corrected(task(id)))
  await expect.poll(()=>button(page,'Regel anwenden').evaluate(b=>
    b.getBoundingClientRect().bottom<=document.querySelector('.main-nav')!.getBoundingClientRect().top)).toBe(true)
  await page.getByRole('button',{name:/Anhören/}).click()
  await expect.poll(()=>page.locator('audio').evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(.1)
  await button(page,'Regel anwenden').click()
  await button(page,'Regel als Tipp').click()
  await expect(page.locator('.grammar-note')).toContainText('Adjektivendungen')
  await button(page,'Tipp ausblenden').click()
  await button(page,'Lösung zeigen').click()
  await expect(page.getByRole('status')).toContainText('Ungewöhnlichem')
  await expect(field(page)).toBeFocused()
  await field(page).fill('Ungew')
  await button(page,'ö einfügen').click()
  await expect(field(page)).toHaveValue('Ungewö')
  await field(page).pressSequentially('hnlichem')
  expect((await saved(page)).grammatik).toBeUndefined()
  await button(page,'Antwort prüfen').click()
  await expect(page.getByText('0 von 3 Schritten auf Anhieb')).toBeVisible()
  await expect(page.getByRole('link',{name:'Gleiche Regel üben'})).toHaveAttribute('href','#grammatik/alltag-endung-2/alltag')
  if(process.env.STATIC_TEST)await expect(page.getByText(/KI-Tutor/)).toHaveCount(0)
  await accessible(page)
  const snapshot=await saved(page)
  expect(snapshot.grammatik![id].level).toBe(0)
  await button(page,'Noch einmal').click()
  await solve(page,id)
  const latest=await saved(page)
  expect(latest.days).toEqual(snapshot.days)
  expect(latest.grammatik![id].due).toEqual(snapshot.grammatik![id].due)
  expect(latest.grammatik![id].score).toBe(3)
  await page.getByRole('link',{name:'Nächste Übung'}).click()
  await expect(page).toHaveURL(/#grammatik\/alltag-.*\/alltag$/)
})

test('an accepted alternative is preserved alongside the actual recorded variant',async({page})=>{
  const id='code-praep-2'
  await page.goto('./#grammatik/'+id)
  await button(page,'Fehler zeigen').click()
  await enter(page,'von dem')
  const example=page.locator('.grammar-example')
  await expect(example.locator('mark')).toHaveText('von dem')
  await expect(example.locator('small')).toContainText('vom')
  await button(page,'Regel anwenden').click()
  await enter(page,'von der')
  await expect(page.getByText('2 von 3 Schritten auf Anhieb')).toBeVisible()
  await page.getByRole('link',{name:'Fortschritt',exact:true}).click()
  await page.reload()
  await expect(page.getByText(/0 von 1 geübten Aufgaben/)).toBeVisible()
})

test('daily round and progress expose an overdue pattern and accept real grammar credit',async({page})=>{
  const id='azure-endung-2'
  const state=creditGrammar(initial(),id,2,new Date(Date.now()-86400000))
  await page.goto('./')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[storageKey,JSON.stringify(state)])
  await page.reload()
  await page.getByRole('link',{name:'Wiederholen 1'}).click()
  await expect(page.getByRole('link',{name:'Fehlersuche 1 fällig'})).toBeVisible()
  await page.getByRole('link',{name:/Deine Tagesrunde/}).click()
  await expect(page.getByRole('button',{name:/Fehlersuche.*Adjektivendungen/})).toBeVisible()
  await button(page,'Runde starten').click()
  await expect(page).toHaveURL(/#plan\/grammatik\/azure-endung-2$/)
  await solve(page,id)
  const latest=await saved(page)
  expect(latest.days[localDay()]).toBe(1)
  expect(latest.plan?.marks['grammatik:'+id]).toBe('ok')
  await button(page,'Weiter').click()
  await expect(page).not.toHaveURL(/grammatik/)
  await expect(page.getByText(/Aufgabe 2 von/)).toBeVisible()
})

test('grammar tutor handoff uses only canonical sentences and awaits explicit submission',async({page})=>{
  test.skip(!!process.env.STATIC_TEST,'Local tutor only')
  const messages:{messages:{text:string}[]}[]=[]
  await page.route('**/api/tutor',async r=>{
    messages.push(r.request().postDataJSON())
    await r.fulfill({json:{reply:'Wie würdest du dein Team fragen?',correction:'',explanation:''}})
  })
  const id='code-konjunktiv-1'
  await page.goto('./#grammatik/'+id+'/code')
  await solve(page,id)
  await page.getByRole('link',{name:/Mit dem KI-Tutor/}).click()
  await button(page,'Grammatikfrage einsetzen').click()
  await expect(field(page)).toHaveValue(tutorExercise(task(id)))
  expect(messages).toHaveLength(0)
  await button(page,'Senden').click()
  await expect(page.getByText('Wie würdest du dein Team fragen?')).toBeVisible()
  expect(messages[0].messages).toEqual([{role:'user',text:tutorExercise(task(id))}])
  await page.getByRole('link',{name:'Zurück zur Fehlersuche'}).click()
  await expect(page).toHaveURL(/#grammatik\/code$/)
  await page.goto('./#tutor')
  await expect(page.getByRole('log')).not.toContainText('Wie würdest du dein Team fragen?')
})
