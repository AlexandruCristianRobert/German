import {test, expect, type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {readFile} from 'node:fs/promises'
import {initial,storageKey,type State} from '../src/learning'
import {blankDraft} from '../src/ownTypes'

const current:State={...initial(),name:'Max',days:{'2026-07-14':3},
  drafts:{'code-01':'Mein eigener Entwurf.'},done:{'alltag-01/reading':true},
  reviews:{'code-01-0':{level:1,due:3200}}}
const outside:State={...initial(),name:'Anne',goal:8,focus:'azure',days:{'2026-07-15':18},
  drafts:{'code-01':'Andere Fassung.','azure-01':'Vor der Freigabe prüfen wir alles.'},
  writingOriginals:{'azure-01':'Zuerst prüfen wir alles.'},
  own:[{...blankDraft('azure'),id:'1'.repeat(24),term:'die Freigabe',meaning:'approval'}],
  courseSentences:{'code-2':'Würden Sie meinen Vorschlag prüfen?'},
  javascript:{porto:{source:'console.log(42)',note:'Noch nicht vollständig.',gap:'',day:'2026-07-15'}},
  radio:{markt:{notes:'Samstag',reply:'',choices:[-1,-1,-1],withText:false,checked:false}}}
const btn=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const field=(page:Page)=>page.getByPlaceholder('Vorname (optional)')
const input=(page:Page)=>page.locator('input[type=file]')
const modal=(page:Page)=>page.getByRole('dialog')
const saved=async(page:Page):Promise<State>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),storageKey)
async function seed(page:Page,raw=JSON.stringify(current)){
  await page.addInitScript(({key,raw})=>{
    if(!sessionStorage.getItem('seed')){
      localStorage.setItem(key,raw)
      localStorage.setItem('sprachwerk.notebook.v1','[]')
      sessionStorage.setItem('sprachwerk.chat.conversation.free','privater Verlauf')
      sessionStorage.setItem('seed','1')
    }
  },{key:storageKey,raw})
  await page.goto('./#settings')
  await expect(field(page)).toBeVisible()
}
async function inspect(page:Page,source:unknown=outside,name='Lernstand.json'){
  await input(page).setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))})
  await expect(modal(page)).toBeVisible()
}
async function download(page:Page,label:string){
  const event=page.waitForEvent('download')
  await btn(page,label).click()
  const file=await event
  return readFile(await file.path(),'utf8')
}
async function audit(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect(await modal(page).evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}

test('Review differences offline and import only new work. No scores, code execution or transfer to a tutor',async({page,context})=>{
  const workers:string[]=[]
  const privateCalls:string[]=[]
  page.on('worker',worker=>workers.push(worker.url()))
  page.on('request',req=>{if(req.url().includes('/api/'))privateCalls.push(req.url())})
  await page.setViewportSize({width:320,height:680})
  await seed(page)
  if(process.env.STATIC_TEST){
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await page.reload()
  }
  await inspect(page,outside,'a'.repeat(130)+'.json')
  await expect(modal(page).getByRole('heading')).toBeFocused()
  await expect(modal(page).getByRole('row',{name:/Letzter Lerntag/})).toContainText('14.07.2026')
  await expect(modal(page).getByRole('row',{name:/Lektionstexte/}).getByRole('cell')).toHaveText(['1','2','1'])
  await audit(page)
  await page.keyboard.press('Escape')
  await expect(modal(page)).toHaveCount(0)
  await expect(input(page)).toBeFocused()
  expect(await saved(page)).toEqual(current)
  await inspect(page)
  await btn(page,'5 Einträge ergänzen').press('Enter')
  await expect(page.getByText('Neue Inhalte ergänzt.')).toBeFocused()
  const first=await saved(page)
  expect(first).toEqual({...current,drafts:{...outside.drafts,...current.drafts},writingOriginals:outside.writingOriginals,
    own:outside.own,courseSentences:outside.courseSentences,radio:outside.radio,
    javascript:{porto:{source:'console.log(42)',note:'Noch nicht vollständig.',gap:''}}})
  expect(workers).toEqual([])
  expect(privateCalls).toEqual([])
  await inspect(page)
  await expect(page.getByText(/Keine neuen Karten/)).toBeVisible()
  await expect(modal(page).getByRole('button',{name:/Einträge? ergänzen/})).toHaveCount(0)
  await btn(page,'Abbrechen').click()
  await btn(page,'Rückgängig').click()
  await expect(page.getByText('Vorheriger Stand wiederhergestellt.')).toBeFocused()
  expect(await saved(page)).toEqual(current)
  await page.reload()
  await expect(field(page)).toHaveValue('Max')
})

test('Replacement requires confirmation. Export the outgoing version, verify privacy and undo safely',async({page})=>{
  await page.setViewportSize({width:320,height:690})
  await seed(page)
  const data={...outside,chat:'privater Verlauf',reviews:{'azure-01-0':{level:2,due:99,transcript:'privater Verlauf'}}}
  await inspect(page,data)
  await btn(page,'Alles ersetzen').click()
  await expect(modal(page).getByRole('heading')).toHaveText('Lernstand ersetzen?')
  await audit(page)
  expect(JSON.parse(await download(page,'Aktuellen Stand sichern'))).toEqual(current)
  await btn(page,'Zurück').click()
  expect(await saved(page)).toEqual(current)
  await btn(page,'Alles ersetzen').press('Enter')
  await btn(page,'Lernstand ersetzen').press('Enter')
  await expect(page.getByText('Sicherung eingelesen.')).toBeFocused()
  await expect(field(page)).toHaveValue(outside.name)
  const expected={...outside,reviews:{'azure-01-0':{level:2,due:99}}}
  expect(await saved(page)).toEqual(expected)
  expect(JSON.parse(await download(page,'Sicherung laden'))).toEqual(expected)
  expect(await page.evaluate(()=>sessionStorage.getItem('sprachwerk.chat.conversation.free'))).toBe('privater Verlauf')
  await btn(page,'Rückgängig').click()
  expect(await saved(page)).toEqual(current)
  await inspect(page)
  await btn(page,'Alles ersetzen').click()
  await btn(page,'Lernstand ersetzen').click()
  await expect(btn(page,'Rückgängig')).toBeVisible()
  await field(page).fill('Anna')
  await expect(btn(page,'Rückgängig')).toHaveCount(0)
  await page.reload()
  await expect(field(page)).toHaveValue('Anna')
})

test('A change elsewhere blocks confirmation until the learner has seen the updated comparison',async({page,context})=>{
  await seed(page)
  const other=await context.newPage()
  await other.goto('./#settings')
  await inspect(page)
  await btn(page,'Alles ersetzen').click()
  await field(other).fill('Lisa')
  await expect(modal(page).getByRole('alert')).toContainText('Dateiauswahl')
  await expect(btn(page,'Lernstand ersetzen')).toHaveCount(0)
  await btn(page,'Vergleich aktualisieren').click()
  await expect(modal(page).getByRole('heading')).toHaveText('Sicherung prüfen')
  await btn(page,'5 Einträge ergänzen').click()
  await expect(btn(page,'Rückgängig')).toBeVisible()
  expect((await saved(page)).name).toBe('Lisa')
  await field(other).fill('Luisa')
  await expect(btn(page,'Rückgängig')).toHaveCount(0)
  await expect(field(page)).toHaveValue('Luisa')
  expect((await saved(page)).own).toEqual(outside.own)
})

test('Storage failures leave a recoverable draft, never report a successful import and allow retry',async({page})=>{
  await seed(page)
  await page.evaluate(k=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,value){
      if(key===k&&document.body.dataset.full)throw new DOMException('Full','QuotaExceededError')
      return write.call(this,key,value)
    }
    document.body.dataset.full='1'
  },storageKey)
  await field(page).fill('Vorläufig')
  await expect(page.getByText(/Lokales Speichern nicht möglich/)).toBeVisible()
  expect(await saved(page)).toEqual(current)
  expect(JSON.parse(await download(page,'Sicherung laden'))).toEqual({...current,name:'Vorläufig'})
  await inspect(page)
  await btn(page,'Alles ersetzen').click()
  await btn(page,'Lernstand ersetzen').click()
  await expect(modal(page).getByRole('alert')).toContainText('Speichern fehlgeschlagen')
  await expect(page.getByText('Sicherung eingelesen.')).toHaveCount(0)
  await expect(field(page)).toHaveValue('Vorläufig')
  expect(await saved(page)).toEqual(current)
  await page.evaluate(()=>delete document.body.dataset.full)
  await btn(page,'Lernstand ersetzen').click()
  await expect(page.getByText('Sicherung eingelesen.')).toBeVisible()
  expect(await saved(page)).toEqual(outside)
  await btn(page,'Rückgängig').click()
  expect(await saved(page)).toEqual({...current,name:'Vorläufig'})
})

test('Malformed local data remains downloadable unchanged until explicit replacement',async({page})=>{
  const broken='{"version":1,"drafts":{"code-01":"Grüße, noch nicht fertig'
  await seed(page,broken)
  await expect(page.getByText(/gespeicherte Lernstand ist nicht lesbar/)).toBeVisible()
  await field(page).fill('Temporär')
  expect(await page.evaluate(k=>localStorage.getItem(k),storageKey)).toBe(broken)
  expect(await download(page,'Rohdaten herunterladen')).toBe(broken)
  await inspect(page)
  await expect(modal(page).getByRole('button',{name:/Einträge ergänzen/})).toHaveCount(0)
  await btn(page,'Alles ersetzen').click()
  await expect(modal(page).getByRole('button',{name:'Rohdaten herunterladen'})).toBeVisible()
  await btn(page,'Lernstand ersetzen').click()
  await expect(page.getByText('Sicherung eingelesen.')).toBeVisible()
  await expect(btn(page,'Rückgängig')).toHaveCount(0)
  expect(await saved(page)).toEqual(outside)
  await page.reload()
  await expect(field(page)).toHaveValue('Anne')
})

test('Malformed UTF-8 cannot silently replace a German draft with invalid characters',async({page})=>{
  await seed(page)
  const first=JSON.stringify({...outside,name:'Z~Z'}).split('~')
  const buffer=Buffer.concat([Buffer.from(first[0]),Buffer.from([255]),Buffer.from(first[1])])
  await input(page).setInputFiles({name:'invalid.json',mimeType:'application/json',buffer})
  await expect(page.getByText(/keine gültige/)).toBeVisible()
  await expect(modal(page)).toHaveCount(0)
  expect(await saved(page)).toEqual(current)
})

test('When all 300 card slots are filled the learner sees the limit rather than a misleading empty comparison',async({page})=>{
  const own=Array.from({length:300},(_,i)=>({...blankDraft(),term:'Ausdruck '+i,meaning:'phrase',id:i.toString(16).padStart(24,'0')}))
  await seed(page,JSON.stringify({...current,own}))
  await inspect(page,{...initial(),own:outside.own})
  await expect(modal(page).getByText(/höchstens 300 Karten/)).toBeVisible()
  await expect(page.getByText(/Keine neuen Karten/)).toHaveCount(0)
  await btn(page,'Abbrechen').click()
  expect((await saved(page)).own).toEqual(own)
})

test('Transferred summaries and opinions stay editable without claiming quiz results',async({page})=>{
  await page.setViewportSize({width:320,height:710})
  await seed(page)
  const data={...initial(),
    reader:{hof:{responses:[],pinned:[],draft:'Die Bank soll bleiben.'}},
    radio:{markt:{...outside.radio!.markt,reply:'Wir brauchen den Markt.'}}}
  await inspect(page,data)
  await btn(page,'2 Einträge ergänzen').click()
  await expect(page.getByText('Neue Inhalte ergänzt.')).toBeVisible()
  await page.goto('./#lesen/hof')
  await page.getByText('Kurzfassung bearbeiten').click()
  const summary=page.getByRole('textbox',{name:'Deine Kurzfassung'})
  await expect(summary).toHaveValue(data.reader.hof.draft)
  await summary.fill('')
  await expect(summary).toBeFocused()
  await summary.fill('Die Bank im Hof ist wichtig.')
  await expect(btn(page,'Kurzfassung abschließen')).toHaveCount(0)
  await page.goto('./#radio/markt')
  await btn(page,'Antwort').click()
  const draft=page.getByRole('textbox',{name:'Dein Beitrag'})
  await expect(draft).toHaveValue(data.radio.markt.reply)
  await draft.fill('')
  await expect(draft).toBeFocused()
  await draft.fill('Ich kaufe sehr gern auf dem Markt ein.')
  const actual=await saved(page)
  expect(actual.days).toEqual(current.days)
  expect(actual.reader!.hof.draft).toBe('Die Bank im Hof ist wichtig.')
  expect(actual.reader!.hof.readDay).toBeUndefined()
  expect(actual.radio!.markt.reply).toBe('Ich kaufe sehr gern auf dem Markt ein.')
  expect(actual.radio!.markt.checked).toBe(false)
  expect(actual.radio!.markt.day).toBeUndefined()
})
