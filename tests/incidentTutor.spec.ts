import { expect, test, type Page } from '@playwright/test'
import { incidents, type Incident } from '../src/content/incidents'
import type { IncidentDraft } from '../src/incidentTypes'
import { incidentPrompt } from '../src/incidentPrompt'
import { initial, storageKey, type State } from '../src/learning'

test.skip(!!process.env.STATIC_TEST,'Der KI-Tutor läuft nur lokal.')

const [booking,quote,retry]=incidents
const link=(task:Incident)=>'#tutor/'+task.lesson.split('-')[0]+'/'+task.lesson+'/einsatz-'+task.id
const composer=(page:Page)=>page.getByRole('textbox',{name:'Deine Nachricht',exact:true})
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const reply='Wie würdest du deine Vermutung überprüfen?'

function draft(task:Incident,stage:IncidentDraft['stage']):IncidentDraft {
  return {
    selected:task.rows.flatMap((row,i)=>row.relevant?[i]:[]),initial:task.initial.correct,
    stage,revised:stage===4?task.revised.correct:-1,
    observation:'Zwei Ereignisse folgen kurz aufeinander.',
    hypothesis:'Vielleicht hängen die beiden Vorgänge zusammen.',
    note:stage===4?'Wir prüfen die Werte jetzt gemeinsam.':'Private Übergabe aus einem früheren Versuch.',
  }
}

async function setup(page:Page,work:State['incidents']){
  const requests:unknown[]=[]
  await page.route('**/api/tutor',async r=>{
    requests.push(r.request().postDataJSON())
    await r.fulfill({json:{reply,correction:'Wir prüfen die Messwerte gemeinsam.',explanation:'So klingt es etwas präziser.'}})
  })
  const state={...initial(),drafts:{'azure-15':'Private Lektionsnotiz.'},incidents:work}
  await page.addInitScript(({key,raw})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,raw)
    sessionStorage.setItem('sprachwerk.chat.azure.azure-15',JSON.stringify([
      {role:'user',text:'Vertraulicher Verlauf der normalen Lektion.'},
      {role:'assistant',text:'Was meinst du damit?'},
    ]))
  },{key:storageKey,raw:JSON.stringify(state)})
  return requests
}

test('only an explicitly submitted and edited incident message reaches the tutor',async({page})=>{
  const entry=draft(booking,4)
  const work={buchung:entry,quote:{...draft(quote,4),note:'Privater Text aus einem anderen Fall.'}}
  const requests=await setup(page,work)
  await page.goto('./#einsatz/buchung')
  await page.getByRole('link',{name:'Fall mit KI besprechen'}).click()
  await expect(composer(page)).toHaveValue('')
  await expect(page.getByRole('combobox',{name:'Lektion'})).toHaveValue('azure-15/einsatz-buchung')
  await expect(page.getByRole('log')).not.toContainText('Vertraulicher Verlauf')
  await composer(page).fill('Ungesendeter Text.')
  page.once('dialog',d=>d.dismiss())
  await button(page,'Fall einsetzen').click()
  await expect(composer(page)).toHaveValue('Ungesendeter Text.')
  page.once('dialog',d=>d.accept())
  await button(page,'Fall einsetzen').click()
  const prompt=incidentPrompt(booking,entry)!
  await expect(composer(page)).toHaveValue(prompt)
  const edited=prompt.replace(entry.note,'Wir prüfen die Messwerte heute.')
  await composer(page).fill(edited)
  expect(requests).toEqual([])
  await button(page,'Senden').click()
  await expect(page.getByText(reply,{exact:true})).toBeVisible()
  expect(requests).toEqual([{mode:'azure',messages:[{role:'user',text:edited}]}])
  await button(page,'Original und Korrektur lokal merken').click()
  await expect(button(page,'Im Korrekturheft')).toBeVisible()
  const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('sprachwerk.notebook.v1')!)[0].original)
  expect(original).toBe('Wir prüfen die Messwerte heute.')
  await page.reload()
  await expect(page.getByText(reply,{exact:true})).toBeVisible()
  await page.getByRole('combobox',{name:'Lektion'}).selectOption(booking.lesson)
  await expect(page.getByRole('log')).toContainText('Vertraulicher Verlauf')
  await expect(page.getByRole('log')).not.toContainText(reply)
  await page.goto('./'+link(booking))
  await expect(page.getByText(reply,{exact:true})).toBeVisible()
  await page.getByRole('link',{name:'Zurück zur Störungsanalyse'}).click()
  await expect(page).toHaveURL(/#einsatz\/buchung$/)
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).incidents,storageKey)
  expect(saved).toEqual(work)
  expect(requests).toHaveLength(1)
})

test('new evidence in each technical track unlocks a draft without a hidden handover',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  const requests=await setup(page,{quote:draft(quote,3),wiederholung:draft(retry,3)})
  for(const task of [quote,retry]){
    await page.goto('./'+link(task))
    await expect(page.getByRole('combobox',{name:'Lektion'})).toHaveValue(task.lesson+'/einsatz-'+task.id)
    await expect(composer(page)).toHaveValue('')
    await expect(page.getByRole('log')).not.toContainText(reply)
    await button(page,'Fall einsetzen').click()
    const text=await composer(page).inputValue()
    expect(text).toContain(task.update)
    expect(text).not.toContain('Private Übergabe')
    expect(text).not.toContain(task.model)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true)
    if(task===retry){
      expect(requests).toEqual([])
      await button(page,'Senden').click()
      await expect(page.getByText(reply,{exact:true})).toBeVisible()
      expect(requests).toEqual([{mode:'code',messages:[{role:'user',text}]}])
    }
  }
})

test('unfinished, stale and mismatched links never offer another conversation or a private draft',async({page})=>{
  const requests=await setup(page,{
    buchung:draft(booking,2),quote:{...draft(quote,4),selected:[]},wiederholung:draft(retry,4),
  })
  for(const href of [link(booking),link(quote),'#tutor/azure/azure-15/einsatz-wiederholung',
    '#tutor/azure/code-05/einsatz-wiederholung','#tutor/code/code-05/einsatz-unbekannt']){
    await page.goto('./'+href)
    await expect(page.getByRole('heading',{name:'Störungsanalyse',exact:true})).toBeVisible()
    await expect(page.getByRole('link',{name:'Zurück zur Störungsanalyse'})).toBeVisible()
    await expect(button(page,'Fall einsetzen')).toHaveCount(0)
    await expect(composer(page)).toHaveCount(0)
    await expect(page.getByRole('main')).not.toContainText('Vertraulicher Verlauf')
    await expect(page.getByRole('main')).not.toContainText('Private Übergabe')
  }
  expect(requests).toEqual([])
})

test('resetting the case elsewhere withdraws its prompt without erasing the open message',async({page,context})=>{
  const requests=await setup(page,{buchung:draft(booking,4)})
  await page.goto('./'+link(booking))
  await expect(button(page,'Fall einsetzen')).toBeVisible()
  await composer(page).fill('Mein Entwurf bleibt hier.')
  const other=await context.newPage()
  await other.goto('./#home')
  await other.evaluate(({key,value})=>localStorage.setItem(key,value),{key:storageKey,value:JSON.stringify(initial())})
  await expect(page.getByText(/Störungsanalyse wurde zurückgesetzt/)).toBeVisible()
  await expect(button(page,'Fall einsetzen')).toHaveCount(0)
  await expect(composer(page)).toHaveValue('Mein Entwurf bleibt hier.')
  expect(requests).toEqual([])
  await page.reload()
  await expect(page.getByRole('heading',{name:'Störungsanalyse',exact:true})).toBeVisible()
  await expect(composer(page)).toHaveCount(0)
})
