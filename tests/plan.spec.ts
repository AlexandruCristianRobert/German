import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { deck, findLesson } from '../src/content'
import { puzzles } from '../src/content/syntax'
import { initial, storageKey, localDay, type State } from '../src/learning'
import { question } from '../src/recallLogic'

const saved=(page:Page):Promise<State>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),storageKey)
test('preview, pause and refocus the daily plan without changing preferences',async({page})=>{
  await page.setViewportSize({width:360,height:812})
  await page.goto('./#home')
  await page.getByRole('link',{name:/Deine Tagesrunde/}).click()
  const focus=page.getByRole('combobox',{name:'Lernpfad für diese Runde'})
  await focus.selectOption('alltag')
  expect((await saved(page)).plan).toBeUndefined()
  await expect(page.locator('.round-queue li')).toHaveCount(5)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
  await page.getByRole('button',{name:'Runde starten'}).click()
  await expect(page).toHaveURL(/#plan\/drill\/alltag-01\/reading$/)
  const l=findLesson('alltag-01')!
  await page.getByRole('button',{name:l.read.choices[l.read.correct]}).click()
  await page.getByRole('button',{name:'Weiter'}).click()
  await expect(page.getByText('Aufgabe 2 von 5',{exact:false})).toBeVisible()
  await page.getByRole('link',{name:'Später'}).click()
  await expect(page.getByText('Aufgabe 3 von 5',{exact:false})).toBeVisible()
  await page.reload()
  await page.getByRole('link',{name:'Zur Tagesrunde'}).click()
  await expect(page.getByText('1 von 5 bearbeitet')).toBeVisible()
  await focus.selectOption('azure')
  expect((await saved(page)).plan?.focus).toBe('alltag')
  await page.getByRole('button',{name:'Anpassen und fortsetzen'}).click()
  await expect(page).toHaveURL(/#plan\/drill\/azure-/)
  const data=await saved(page)
  expect(data.focus).toBe('mix')
  expect(data.plan?.marks).toEqual({'drill:alltag-01/reading':'ok'})
  expect(data.plan?.items.slice(1).every(i=>i.id.startsWith('azure-'))).toBe(true)
  await page.goto('./#progress')
  await page.getByRole('link',{name:/Tagesrunde fortsetzen/}).click()
  await expect(focus).toHaveValue('azure')
})

test('mixed daily round uses the real exercise, vocabulary, syntax and speaking records',async({page})=>{
  await page.goto('./')
  const s=initial()
  const day=localDay()
  s.plan={day,focus:'mix',marks:{},items:[
    {kind:'drill',id:'alltag-01/reading',reason:'missed'},
    {kind:'recall',id:deck[0].id,reason:'due'},
    {kind:'syntax',id:'code-01',reason:'due'},
    {kind:'shadow',id:'azure-01',reason:'due'},
  ]}
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[storageKey,JSON.stringify(s)])
  await page.reload()
  await page.goto('./#plan')
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await click('Runde fortsetzen')
  const l=findLesson('alltag-01')!
  await page.getByRole('button',{name:l.read.choices[(l.read.correct+1)%l.read.choices.length]}).click()
  await click('Weiter')
  const gaps=page.getByRole('textbox')
  for(const [i,answer] of question(deck[0]).answers.entries())await gaps.nth(i).fill(answer)
  await click('Prüfen')
  await click('Weiter')
  const group=page.getByRole('group',{name:'Satzteile'})
  for(const part of puzzles.find(p=>p.id==='code-01')!.parts)await group.getByRole('button',{name:part,exact:true}).first().click()
  await click('Prüfen')
  await click('Weiter')
  await page.getByText('Ohne Audio üben').click()
  await page.getByRole('checkbox',{name:/alle drei Sätze/}).check()
  await page.getByRole('checkbox',{name:/eigene Antwort/}).check()
  await click('Ziemlich flüssig')
  await click('Weiter')
  await expect(page.getByRole('heading',{name:'Tagesrunde geschafft!'})).toBeVisible()
  const data=await saved(page)
  expect(data.days[day]).toBe(4)
  expect(data.plan?.marks).toEqual({'drill:alltag-01/reading':'practice',['recall:'+deck[0].id]:'ok','syntax:code-01':'ok','shadow:azure-01':'ok'})
  expect(data.syntax?.['code-01']?.day).toBe(day)
  expect(data.shadow?.['azure-01']?.day).toBe(day)
  expect(data.recall?.[deck[0].id]?.day).toBe(day)
  await click('Noch einmal üben')
  await page.getByRole('button',{name:l.read.choices[l.read.correct]}).click()
  await click('Weiter')
  await expect(page.getByText('Gelöst',{exact:true})).toHaveCount(4)
  await page.reload()
  await expect(page.getByText('4 von 4 bearbeitet')).toBeVisible()
})

test('a late-night answer survives midnight and earns credit on its submission date',async({page})=>{
  await page.clock.setFixedTime(new Date(2028,1,29,23,59,30))
  const s=initial()
  s.plan={day:'2028-02-29',focus:'mix',marks:{},items:[{kind:'drill',id:'code-01/grammar',reason:'new'}]}
  await page.goto('./#home')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[storageKey,JSON.stringify(s)])
  await page.reload()
  await page.goto('./#plan/drill/code-01/grammar')
  const gap=page.getByRole('textbox',{name:'Lücke'})
  const answer=findLesson('code-01')!.grammar.answers[0]
  await gap.fill(answer)
  await page.clock.setFixedTime(new Date(2028,2,1,0,0,4))
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await expect(page.getByText(/Ein neuer Tag hat begonnen/)).toBeVisible()
  await expect(gap).toHaveValue(answer)
  await page.getByRole('button',{name:'Prüfen'}).click()
  await page.getByRole('button',{name:'Weiter'}).click()
  await expect(page.getByText('0 von 4 bearbeitet')).toBeVisible()
  expect((await saved(page)).days).toEqual({'2028-03-01':1})
})

test('lesson cards complete the daily task only after the whole set',async({page})=>{
  const s=initial()
  const day=localDay()
  s.plan={day,focus:'alltag',marks:{},items:[{kind:'drill',id:'alltag-01/words',reason:'continue'}]}
  await page.goto('./#home')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[storageKey,JSON.stringify(s)])
  await page.reload()
  await page.goto('./#plan/drill/alltag-01/words')
  for(let n=0;n<6;n++){
    await page.getByRole('button',{name:'Antwort zeigen'}).click()
    expect((await saved(page)).days).toEqual({})
    await page.getByRole('button',{name:/Gewusst/}).click()
  }
  await page.getByRole('button',{name:'Weiter'}).click()
  await expect(page.getByText('1 von 1 bearbeitet')).toBeVisible()
  const data=await saved(page)
  expect(data.days[day]).toBe(1)
  expect(Object.keys(data.reviews)).toHaveLength(6)
  expect(data.done['alltag-01/words']).toBe(true)
})

test('completed rounds step through difficult items and include missing lesson context',async({page})=>{
  const s=initial()
  s.plan={day:localDay(),focus:'mix',marks:{
    'drill:azure-04/lab':'practice','drill:code-02/writing':'practice',
  },items:[
    {kind:'drill',id:'azure-04/lab',reason:'new'},
    {kind:'drill',id:'code-02/writing',reason:'new'},
  ]}
  await page.goto('./#home')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[storageKey,JSON.stringify(s)])
  await page.reload()
  await page.goto('./#plan')
  const lesson=findLesson('azure-04')!
  const lab=lesson.lab!
  await page.getByRole('button',{name:'Noch einmal üben'}).click()
  await page.getByText('Situation nachlesen').click()
  await expect(page.getByText(lesson.reading)).toBeVisible()
  await page.getByRole('button',{name:lab.choices[lab.correct]}).click()
  await page.getByRole('button',{name:'Weiter'}).click()
  await expect(page).toHaveURL(/code-02\/writing$/)
  await page.getByText('Situation nachlesen').click()
  await expect(page.locator('pre code')).toHaveText(findLesson('code-02')!.lab!.code)
  await page.getByText('Transkript anzeigen').click()
  await expect(page.getByText(findLesson('code-02')!.listening)).toBeVisible()
})
