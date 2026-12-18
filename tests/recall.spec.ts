import {test, expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {deck} from '../src/content'
import {question} from '../src/recallLogic'
import {initial,storageKey,type State} from '../src/learning'

test('two gaps, specific German feedback, immediate retry, scheduling and keyboard access',async({page})=>{
  await page.setViewportSize({width:360,height:820})
  const card=deck[0]
  const [first,second]=question(card).answers
  await page.goto('./#words/context/'+card.id)
  const gap=page.getByRole('textbox')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await expect(gap).toHaveCount(2)
  await gap.first().fill(first.toLocaleUpperCase('de'))
  await gap.first().press('Enter')
  await expect(gap.last()).toBeFocused()
  await gap.last().fill(second)
  await button('Prüfen').click()
  await expect(page.getByRole('alert')).toContainText('Groß- und Kleinschreibung')
  await expect(gap.first()).toBeFocused()
  const data=():Promise<State>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),storageKey)
  const result=await data()
  expect(result.reviews[card.id].level).toBe(0)
  expect(Object.values(result.days)).toEqual([1])
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  await gap.first().fill(first)
  await gap.first().press('Enter')
  await expect(page.getByRole('heading',{name:'Jetzt stimmt es!'})).toBeFocused()
  await expect(page.getByText(question(card).note)).toBeVisible()
  await button('Auswertung').click()
  await button('Schwierige Formen wiederholen').click()
  await gap.first().fill(first)
  await gap.last().fill(second)
  await button('Prüfen').click()
  await expect(page.getByText('Gut wiederholt!')).toBeVisible()
  await button('Auswertung').click()
  await expect(page.getByText('Vor dem Termin wiederholt')).toBeVisible()
  await expect(button('Schwierige Formen wiederholen')).toBeVisible()
  expect((await data()).reviews[card.id]).toEqual(result.reviews[card.id])
  expect(Object.values((await data()).days)).toEqual([1])
})

test('practice a filtered word in context, reveal a model, return to the same search',async({page})=>{
  const card=deck.find(c=>c.id==='azure-01-0')!
  await page.goto('./#words')
  const search=page.getByRole('searchbox')
  await search.fill(card.en)
  const entry=page.getByRole('listitem',{name:card.de,exact:true})
  await entry.getByRole('button',{name:card.de}).click()
  await entry.getByRole('button',{name:'Im Satz üben'}).click()
  await expect(page.getByRole('heading',{name:card.en})).toBeVisible()
  const first=page.getByRole('textbox').first()
  await first.fill('lst')
  await first.evaluate((e:HTMLInputElement)=>e.setSelectionRange(1,1))
  await page.getByRole('button',{name:'ö einfügen',exact:true}).click()
  await expect(first).toHaveValue('löst')
  await page.getByRole('button',{name:'Grundform zeigen'}).click()
  await expect(page.getByText(card.de,{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'Lösung zeigen'}).click()
  await expect(page.getByText(/Ohne eigenen Versuch/)).toBeVisible()
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).days,storageKey)).toEqual({})
  await page.getByRole('button',{name:'Zum Wortschatz'}).click()
  await expect(search).toHaveValue(card.en)
  await expect(entry.getByRole('button',{name:card.de})).toBeFocused()
})

test('two rounds clear seven due expressions without recycling answered cards',async({page})=>{
  const selection=deck.slice(0,7)
  const state=initial()
  for(const card of selection)state.reviews[card.id]={level:1,due:100}
  await page.goto('./')
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),[storageKey,JSON.stringify(state)])
  await page.reload()
  await page.goto('./#words/context/due')
  for(const [i,card] of selection.entries()){
    if(i===6)await page.getByRole('button',{name:'Nächste Runde'}).click()
    await expect(page.getByRole('heading',{name:card.en})).toBeVisible()
    for(const [index,answer] of question(card).answers.entries())await page.getByRole('textbox').nth(index).fill(answer)
    await page.getByRole('button',{name:'Prüfen'}).click()
    await page.getByRole('button',{name:i>=5?'Auswertung':'Weiter'}).click()
  }
  await expect(page.getByRole('button',{name:'Nächste Runde'})).toHaveCount(0)
  await expect(page.getByText('1 von 1 auf Anhieb richtig')).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Für diese Auswahl gibt es gerade keine Sätze/)).toBeVisible()
})
