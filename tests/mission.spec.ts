import {test, expect, type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {missions} from '../src/missions'
import {storageKey,initial} from '../src/learning'

const url='./#tutor/mission/alltag-abschied'
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const field=(page:Page)=>page.getByRole('textbox',{name:'Deine Nachricht'})
const situation=(page:Page)=>page.getByRole('combobox',{name:'Situation'})
const sent='Der Bildband wäre schön, aber zu schwer. Wie wäre es mit einem Foto?'
const draft='Das ist ein privater Entwurf.'
const answer={reply:'Wie viel kostet das Foto denn?',correction:'Wie wäre es stattdessen mit einem Foto?',explanation:'So wird der Gegensatz deutlich.'}
const result={
  rounds:1,
  goals:[{status:'met',quote:'aber zu schwer',tip:'Dein Einwand war verständlich.'},
    {status:'partial',quote:'mit einem Foto',tip:'Ergänze einen Preis.'},
    {status:'open',quote:'',tip:'Vereinbare einen Termin.'}],
  strength:'Dein Vorschlag ist gut begründet.',language:'Du könntest höflicher fragen.',challenge:'Schlage eine Uhrzeit vor.',
}
async function audit(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}

test('A direct situation URL on Pages stays public and makes no tutor requests',async({page})=>{
  test.skip(!process.env.STATIC_TEST,'Static build')
  const requests:string[]=[]
  await page.route('**/api/**',route=>{requests.push(route.request().url());return route.abort()})
  await page.goto(url)
  await expect(page.locator('.hero')).toBeVisible()
  await expect(page.locator('.chat, .mission-brief')).toHaveCount(0)
  await expect(page.getByText('Gesprächstraining')).toHaveCount(0)
  expect(requests).toEqual([])
})

test.describe('Local Gesprächstraining',()=>{
  test.skip(!!process.env.STATIC_TEST,'Local only')
  test.beforeEach(async({page})=>{
    await page.route('**/api/**',route=>route.abort())
    await page.route('**/api/tutor',route=>route.fulfill({json:answer}))
    await page.route('**/api/assessment',route=>route.fulfill({json:result}))
  })
  test('All twelve roles have goals, a question and optional sentence starters before any request',async({page})=>{
    const requests:string[]=[]
    page.on('request',req=>{if(req.url().includes('/api/'))requests.push(req.url())})
    await page.setViewportSize({width:320,height:740})
    await page.goto('./#tutor')
    await page.getByRole('button',{name:/Mit Gesprächszielen üben/}).click()
    await expect(situation(page).locator('option')).toHaveCount(12)
    await audit(page)
    for(const m of missions){
      await situation(page).selectOption(m.id)
      await expect(page.locator('.conversation')).toContainText(m.opening)
      await expect(page.locator('.mission-brief li')).toHaveText(m.goals)
      await expect(page.locator('.mission-brief button')).toHaveText(m.starters)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
    }
    await situation(page).selectOption(missions[0].id)
    await page.getByText('Satzanfänge zur Auswahl').click()
    await page.locator('.mission-brief button').first().click()
    await expect(field(page)).toBeFocused()
    await expect(field(page)).toHaveValue('An deiner Idee gefällt mir besonders, dass ')
    await expect(button(page,'Auswertung anfordern')).toHaveCount(0)
    page.once('dialog',d=>d.dismiss())
    await situation(page).selectOption('code-spielplan')
    await expect(situation(page)).toHaveValue('alltag-abschied')
    await expect(field(page)).toHaveValue(/An deiner Idee/)
    expect(requests).toEqual([])
  })

  test('Evaluate only submitted exchanges, keep feedback separate and resume with the draft',async({page})=>{
    const requests:unknown[]=[]
    page.on('request',r=>{if(r.url().includes('/api/'))requests.push(r.postDataJSON())})
    await page.setViewportSize({width:320,height:740})
    await page.goto(url)
    await field(page).fill(sent)
    await field(page).press('Enter')
    await page.getByRole('button',{name:/Original und Korrektur lokal merken/}).click()
    await field(page).fill(draft)
    await button(page,'Auswertung anfordern').press('Enter')
    const report=page.locator('.mission-report')
    await expect(report.locator('summary')).toBeFocused()
    await expect(report).toContainText('1 von 3 Zielen erreicht')
    await expect(report.locator('blockquote')).toHaveText(['„aber zu schwer“','„mit einem Foto“'])
    await expect(report).toContainText(result.challenge)
    await audit(page)
    await button(page,'Im Gespräch ausprobieren').click()
    await expect(field(page)).toBeFocused()
    await expect(field(page)).toHaveValue(draft)
    const next='Ich könnte das Foto für fünf Euro um vier abholen.'
    await field(page).fill(next)
    await field(page).press('Enter')
    await expect(page.locator('.assistant')).toHaveCount(2)
    await expect(page.locator('.conversation .mission-report summary')).toBeVisible()
    await expect(button(page,'Auswertung anfordern')).toBeEnabled()
    const base={mode:'mission',mission:'alltag-abschied'}
    const first={role:'user',text:sent}
    const partner={role:'assistant',text:answer.reply}
    expect(requests).toEqual([{...base,messages:[first]},{...base,messages:[first,partner]},{...base,messages:[first,partner,{role:'user',text:next}]}])
    await situation(page).selectOption('azure-einladung')
    await expect(page.locator('.assistant')).toHaveCount(0)
    await field(page).fill('Die Vorführung finde ich wichtig.')
    await field(page).press('Enter')
    await expect(page.locator('.assistant')).toHaveCount(1)
    await situation(page).selectOption('alltag-abschied')
    await expect(page.locator('.assistant')).toHaveCount(2)
    await page.reload()
    await expect(report.locator('summary')).toContainText('1 von 3')
    page.once('dialog',d=>d.accept())
    await button(page,'Gespräch löschen').click()
    await expect(report).toHaveCount(0)
    await expect(page.locator('.assistant')).toHaveCount(0)
    await situation(page).selectOption('azure-einladung')
    await expect(page.locator('.assistant')).toHaveCount(1)
    expect(requests).toHaveLength(4)
  })

  test('A cross-tab change of focus never reassigns the fallback conversation',async({page})=>{
    await page.goto('./#tutor/mission')
    await expect(situation(page)).toHaveValue('alltag-abschied')
    await field(page).fill(sent)
    await field(page).press('Enter')
    await expect(page.locator('.assistant')).toBeVisible()
    await page.evaluate(({key,value})=>{
      const target='sprachwerk.chat.mission.code-spielplan'
      sessionStorage.setItem(target,'[]')
      localStorage.setItem(key,value)
      window.dispatchEvent(new StorageEvent('storage',{key,newValue:value}))
    },{key:storageKey,value:JSON.stringify({...initial(),focus:'code'})})
    await field(page).fill(draft)
    await expect(situation(page)).toHaveValue('alltag-abschied')
    expect(await page.evaluate(()=>sessionStorage.getItem('sprachwerk.chat.mission.code-spielplan'))).toBe('[]')
    await page.reload()
    await expect(situation(page)).toHaveValue('code-spielplan')
    await expect(page.locator('.assistant')).toHaveCount(0)
    await situation(page).selectOption('alltag-abschied')
    await expect(page.locator('.assistant')).toHaveCount(1)
  })

  test('A failed follow-up restores the draft without reopening the previous assessment',async({page})=>{
    await page.goto(url)
    await field(page).fill(sent)
    await field(page).press('Enter')
    await button(page,'Auswertung anfordern').click()
    await button(page,'Im Gespräch ausprobieren').click()
    await page.route('**/api/tutor',r=>r.fulfill({status:502}))
    await field(page).fill(draft)
    await field(page).press('Enter')
    await expect(page.getByRole('alert')).toContainText('Keine Antwort von Codex')
    await expect(field(page)).toHaveValue(draft)
    await expect(field(page)).toBeFocused()
    await expect(page.locator('.mission-report')).not.toHaveAttribute('open','')
  })

  test('Cancel a pending assessment, reject stale results and retry without resending the draft',async({page})=>{
    let calls=0
    let release!:()=>void
    const pause=new Promise<void>(r=>{release=r})
    await page.route('**/api/assessment',async route=>{
      calls++
      if(calls===1){await pause;return route.abort().catch(()=>{})}
      return route.fulfill({json:calls===2?{...result,rounds:2}:result})
    })
    await page.goto(url)
    await field(page).fill(sent)
    await field(page).press('Enter')
    await expect(page.locator('.assistant')).toHaveCount(1)
    await field(page).fill(draft)
    const review=button(page,'Auswertung anfordern')
    await review.press('Enter')
    await expect.poll(()=>calls).toBe(1)
    await expect(situation(page)).toBeDisabled()
    await expect(field(page)).toBeDisabled()
    const cancel=button(page,'Auswertung abbrechen')
    await expect(cancel).toBeFocused()
    await cancel.press('Enter')
    release()
    await expect(review).toBeFocused()
    await review.dispatchEvent('keydown',{key:'Enter',repeat:true})
    await expect(field(page)).toHaveValue(draft)
    expect(calls).toBe(1)
    await review.click()
    await expect(page.getByRole('alert')).toContainText('Auswertung konnte nicht geladen werden')
    await expect(field(page)).toHaveValue(draft)
    await review.click()
    await expect(page.locator('.mission-report')).toContainText(result.challenge)
    await expect(page.locator('.assistant')).toHaveCount(1)
    await expect(field(page)).toHaveValue(draft)
    expect(calls).toBe(3)
  })
})
