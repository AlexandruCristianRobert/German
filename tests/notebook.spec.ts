import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { initial, storageKey, type State } from '../src/learning'
import type { Note } from '../src/notebookStore'

const key='sprachwerk.notebook.v1'
const berlin={original:'Ich bin im Berlin.',correction:'Ich bin in Berlin.',explanation:'Bei Städtenamen ohne Artikel steht in.'}
const team={original:'Wir warten auf der Freigabe.',correction:'Wir warten auf die Freigabe.',explanation:'Warten auf verlangt den Akkusativ.'}
const email={original:'Ich habe ein E-Mail geschrieben.',correction:'Ich habe eine E-Mail geschrieben.',explanation:'Hier steht die feminine Form.'}
const btn=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const field=(page:Page)=>page.getByRole('textbox')
const book=(page:Page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!) as Note[],key)
const profile=(page:Page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!) as State,storageKey)
const counts=async(page:Page)=>Object.values((await profile(page)).days).reduce((a,b)=>a+b,0)
const reminder=(page:Page)=>page.getByRole('link',{name:/Korrekturheft/})
const write=(page:Page,notes:Note[])=>page.evaluate(({key,notes})=>{
  localStorage.setItem(key,JSON.stringify(notes))
},{key,notes})

async function audit(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const report=await new AxeBuilder({page}).include('main').analyze()
  expect(report.violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}

async function start(page:Page,notes:Note[]){
  const requests:string[]=[]
  await page.route('**/api/**',r=>{requests.push(r.request().url());return r.abort()})
  await page.setViewportSize({width:320,height:780})
  await page.goto('./#home')
  await page.evaluate(({key,value})=>localStorage.setItem(key,value),{key:storageKey,value:JSON.stringify(initial())})
  await write(page,notes)
  await page.reload()
  return requests
}

test('the public app never reveals corrections, even with notebook data on the same origin',async({page})=>{
  test.skip(!process.env.STATIC_TEST)
  const requests=await start(page,[berlin])
  await page.goto('./#tutor/heft')
  await expect(page.locator('.hero')).toBeVisible()
  await expect(reminder(page)).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText(berlin.original)
  await expect(page.locator('.notebook')).toHaveCount(0)
  expect(requests).toEqual([])
  expect(await book(page)).toEqual([berlin])
})

test.describe('Local correction practice',()=>{
  test.skip(!!process.env.STATIC_TEST)
  test('oldest due first, personalized gaps, exact feedback, credits, and phone navigation stay local',async({page})=>{
    const overdue={level:1,due:Date.now()-40000,day:'2025-11-02'}
    const requests=await start(page,[team,{...berlin,review:overdue}])
    await expect(reminder(page)).toContainText('2 Korrekturen üben')
    await expect(page.locator('main')).not.toContainText(berlin.original)
    await reminder(page).click()
    await expect(page.getByText('2 von 2',{exact:true})).toBeVisible()
    await expect(page.getByText(berlin.original,{exact:true})).toBeVisible()
    await field(page).fill('Übungsfassung')
    await btn(page,'Lückentext').press('Enter')
    await expect(page.locator('#notebook-gap')).toHaveText('Ich bin Lücke Berlin.')
    await expect(page.locator('.notebook')).not.toContainText(berlin.correction)
    await field(page).fill('in')
    await btn(page,'Neu formulieren').click()
    await expect(field(page)).toHaveValue('Übungsfassung')
    await btn(page,'Lückentext').click()
    await field(page).press('Enter')
    await expect(page.getByRole('heading',{name:'Wie im Vorschlag!'})).toBeFocused()
    await expect(page.locator('.notebook-feedback mark')).toHaveText('in')
    await audit(page)
    expect(await counts(page)).toBe(0)
    await page.getByRole('button',{name:/^Noch unsicher/}).press('Enter')
    await expect(page.getByText('Wiederholung geplant')).toBeVisible()
    const edited=await book(page)
    expect(edited[1].review?.level).toBe(0)
    expect(edited[1].review!.due-Date.now()).toBeGreaterThan(500000)
    expect(await counts(page)).toBe(1)
    await btn(page,'Noch einmal üben').click()
    await field(page).fill(berlin.correction)
    await btn(page,'Vergleichen').click()
    await page.getByRole('button',{name:/^Sehr sicher/}).click()
    await expect(page.getByText('Wiederholung geplant')).toBeVisible()
    expect(await book(page)).toEqual(edited)
    expect(await counts(page)).toBe(1)
    await btn(page,'Nächste Übung').click()
    await expect(page.getByText(team.original,{exact:true})).toBeVisible()
    await field(page).fill('Wir warten auf die Genehmigung.')
    await btn(page,'Vergleichen').press('Enter')
    await page.getByText('Deine neue Antwort vergleichen').click()
    await expect(page.locator('.change-text ins')).toContainText('Freigabe')
    await page.getByRole('button',{name:/^Sicher/}).click()
    await expect(page.getByText('Alles wiederholt')).toBeVisible()
    expect(await counts(page)).toBe(2)
    expect(JSON.stringify(await profile(page))).not.toMatch(/Übungsfassung|Freigabe|Berlin|Korrekturheft/)
    await page.locator('.notebook').getByRole('link',{name:'Heute'}).click()
    await expect(reminder(page)).toHaveCount(0)
    await page.goto('./#tutor/heft')
    await expect(page.getByText('Alles wiederholt')).toBeVisible()
    await audit(page)
    expect(requests).toEqual([])
  })

  test('skipping rotates through every note and changing exercises protects drafts',async({page})=>{
    const requests=await start(page,[berlin,team,email])
    await reminder(page).click()
    for(const n of [berlin,team,email]){
      await expect(page.getByText(n.original,{exact:true})).toBeVisible()
      await btn(page,'Nächste Übung').click()
    }
    await expect(page.getByText(berlin.original,{exact:true})).toBeVisible()
    await field(page).fill('Ich bleibe bis Freitag.')
    page.once('dialog',d=>d.dismiss())
    await page.getByRole('combobox').selectOption('2')
    await expect(page.getByRole('combobox')).toHaveValue('0')
    page.once('dialog',d=>d.dismiss())
    await page.locator('.notebook').getByRole('link',{name:'Heute'}).click()
    await expect(field(page)).toHaveValue('Ich bleibe bis Freitag.')
    await btn(page,'Vergleichen').click()
    await btn(page,'Ohne Bewertung weiter').click()
    expect(await counts(page)).toBe(0)
    expect(await book(page)).toEqual([berlin,team,email])
    expect(requests).toEqual([])
  })

  test('a second tab cannot silently replace the answer or resurrect a deleted original',async({page,context})=>{
    const requests=await start(page,[berlin,team])
    await reminder(page).click()
    const other=await context.newPage()
    await other.goto('./#home')
    await field(page).fill('Meine private Übung')
    await write(other,[team])
    await expect(page.getByRole('alert')).toContainText('nicht mehr verfügbar')
    await expect(field(page)).toHaveValue('Meine private Übung')
    await expect(btn(page,'Vergleichen')).toHaveCount(0)
    page.once('dialog',d=>d.accept())
    await btn(page,'Übung schließen').click()
    await expect(page.getByText(team.original,{exact:true})).toBeVisible()
    await field(page).fill(team.correction)
    await btn(page,'Vergleichen').click()
    const newer=[{...team,review:{day:'2026-03-04',level:2,due:Date.now()+100000}}]
    await write(other,newer)
    await expect(page.getByRole('alert')).toContainText('anderen Tab')
    await expect(page.locator('.notebook-ratings')).toHaveCount(0)
    expect(await book(page)).toEqual(newer)
    expect(await counts(page)).toBe(0)
    expect(requests).toEqual([])
  })

  test('save only the relevant sent sentence and keep the open chat draft unchanged while reviewing',async({page})=>{
    const prompts:string[]=[]
    await page.route('**/api/**',r=>{
      prompts.push(r.request().url())
      return r.fulfill({json:{reply:'Wie gefällt dir die Stadt?',correction:berlin.correction,explanation:berlin.explanation}})
    })
    await page.goto('./#tutor')
    await field(page).fill('Eine andere, private Nachricht. '+berlin.original)
    await btn(page,'Senden').click()
    await btn(page,'Original und Korrektur lokal merken').click()
    await expect(btn(page,'Im Korrekturheft')).toBeVisible()
    expect(await book(page)).toEqual([berlin])
    await field(page).fill('Ich übe seit zwei Wochen.')
    await btn(page,'Im Korrekturheft').click()
    await expect(page.locator('.notebook')).not.toContainText('Eine andere')
    await field(page).fill('Ein Versuch')
    await btn(page,'ä einfügen').click()
    await expect(field(page)).toHaveValue('Ein Versuchä')
    await field(page).press('Control+Enter')
    await btn(page,'Zum Gespräch').click()
    await expect(field(page)).toHaveValue('Ich übe seit zwei Wochen.')
    await expect(field(page)).toBeFocused()
    expect(prompts).toHaveLength(1)
    expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toContain('Ein Versuchä')
  })
})

test.describe('Local draft safety',()=>{
  test.skip(!!process.env.STATIC_TEST)
  test('unsubmitted tutor text survives same-tab navigation without crossing chats, devices or reload',async({page})=>{
    const draft='Ich arbeite seit Kurzem im Entwicklungsteam.'
    const requests:string[]=[]
    await page.route('**/api/**',r=>{requests.push(r.request().url());return r.abort()})
    await page.goto('./#tutor')
    await field(page).fill(draft)
    await page.getByRole('link',{name:'Heute',exact:true}).click()
    await expect(page.locator('.hero')).toBeVisible()
    expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toContain(draft)
    await page.goto('./#tutor/azure/azure-01')
    await expect(field(page)).toHaveValue('')
    await page.goto('./#tutor')
    await expect(field(page)).toHaveValue(draft)
    await expect(page.getByText(/Dein Entwurf ist noch da/)).toBeVisible()
    await page.goto('./#tutor/conversation/')
    await expect(field(page)).toHaveValue(draft)
    await page.getByRole('link',{name:'KI-Tutor'}).click()
    await expect(field(page)).toHaveValue(draft)
    page.once('dialog',d=>d.accept())
    await page.getByRole('combobox',{name:'Modus'}).selectOption('writing')
    await expect(page).toHaveURL(/#tutor\/writing/)
    await page.goBack()
    await expect(field(page)).toHaveValue('')
    await field(page).fill(draft)
    await page.getByRole('link',{name:'Heute',exact:true}).click()
    await expect(page.locator('.hero')).toBeVisible()
    await page.reload()
    await page.getByRole('link',{name:'KI-Tutor'}).click()
    await expect(field(page)).toHaveValue('')
    expect(requests).toEqual([])
  })

  test('leaving during a request offers the interrupted text without automatically resending',async({page})=>{
    const draft='Ich teste die Anwendung.'
    let release!:()=>void
    const hold=new Promise<void>(ok=>{release=ok})
    let requests=0
    await page.route('**/api/tutor',async r=>{
      if(!requests++)await hold
      await r.fulfill({json:{reply:'Wie machst du das?',correction:'',explanation:''}})
    })
    await page.goto('./#tutor')
    await field(page).fill(draft)
    await btn(page,'Senden').click()
    await expect.poll(()=>requests).toBe(1)
    await page.getByRole('link',{name:'Heute',exact:true}).click()
    await expect(page.locator('.hero')).toBeVisible()
    release()
    await page.goBack()
    await expect(field(page)).toHaveValue(draft)
    await expect(page.getByText(/Die letzte Anfrage wurde unterbrochen/)).toBeVisible()
    await page.getByRole('link',{name:'Heute',exact:true}).click()
    await expect(page.locator('.hero')).toBeVisible()
    await page.goBack()
    await expect(field(page)).toHaveValue(draft)
    await expect(page.getByText(/Die letzte Anfrage wurde unterbrochen/)).toBeVisible()
    expect(requests).toBe(1)
    await btn(page,'Senden').click()
    await expect(page.getByText('Wie machst du das?')).toBeVisible()
    await page.getByRole('link',{name:'Heute',exact:true}).click()
    await expect(page.locator('.hero')).toBeVisible()
    await page.goBack()
    await expect(field(page)).toHaveValue('')
    expect(requests).toBe(2)
  })

  test('a generated programming prompt with no personal message cannot become a correction exercise',async({page})=>{
    await page.route('**/api/tutor',r=>r.fulfill({json:{
      reply:'Wie hast du das getestet?',correction:'Ich teste die Anwendung.',explanation:'Präziser formuliert.',
    }}))
    await page.goto('./#js/porto')
    await page.getByRole('link',{name:'JavaScript mit KI besprechen'}).click()
    await btn(page,'JavaScript-Frage einsetzen').click()
    await btn(page,'Senden').click()
    await expect(page.getByText('Präziser formuliert.')).toBeVisible()
    await expect(btn(page,'Original und Korrektur lokal merken')).toHaveCount(0)
    await field(page).fill('Ich testen die Anwendung.')
    await btn(page,'Senden').click()
    await btn(page,'Original und Korrektur lokal merken').click()
    await expect(btn(page,'Im Korrekturheft')).toBeVisible()
    expect((await book(page))[0].original).toBe('Ich testen die Anwendung.')
  })

  test('failure to delete leaves the rewrite protected',async({page})=>{
    await start(page,[berlin])
    await reminder(page).click()
    await field(page).fill('Wir sind in Berlin.')
    await page.evaluate(k=>{
      const save=Storage.prototype.setItem
      Storage.prototype.setItem=function(name,value){
        if(name===k)throw Error('quota')
        return save.call(this,name,value)
      }
    },key)
    page.once('dialog',d=>d.accept())
    await btn(page,'Eintrag löschen').click()
    await expect(page.getByRole('alert')).toContainText('Korrekturheft')
    page.once('dialog',d=>d.dismiss())
    await btn(page,'Zum Gespräch').click()
    await expect(field(page)).toHaveValue('Wir sind in Berlin.')
    expect(await book(page)).toEqual([berlin])
  })
})
