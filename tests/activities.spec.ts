import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { checkItems } from '../src/check'
import { lessons } from '../src/content'

test.beforeEach(async({page})=>{
  await page.setViewportSize({width:360,height:800})
})

test('the B2 check gives targeted recommendations and retains them',async({page})=>{
  await page.goto('./#check')
  for (const [i,q] of checkItems.entries()){
    await page.getByRole('button',{name:q.options[i===0?1:q.answer]}).click()
    await expect(page.getByRole('status')).toContainText(q.why)
    await page.getByRole('button',{name:i===8?'Auswertung':'Weiter'}).click()
  }
  await expect(page.getByRole('heading',{name:'8 von 9 richtig'})).toBeVisible()
  await page.reload()
  await page.getByRole('link',{name:'Jetzt üben'}).click()
  await expect(page.getByRole('textbox',{name:'Lücke'})).toBeVisible()
})

test('fix the TypeScript bug and formulate a polite German request',async({page})=>{
  await page.goto('./#workshop')
  await page.getByRole('button',{name:'Tests ausführen'}).click()
  await expect(page.getByText(/3 von 4 Tests bestanden/)).toBeVisible()
  await page.getByRole('combobox',{name:'Operator'}).selectOption({label:'??'})
  await page.getByRole('button',{name:'Tests ausführen'}).click()
  await page.getByRole('textbox',{name:'Fehlendes Wort'}).fill('Könntest')
  await page.getByRole('button',{name:'Kommentar prüfen'}).click()
  await expect(page.getByText(/Übung fürs Tagesziel gezählt/)).toBeVisible()
})

test('restrict pipeline triggers, run the push matrix, and move on',async({page})=>{
  await page.goto('./#pipelines')
  await page.getByRole('checkbox',{name:'feature/*'}).uncheck()
  await page.getByRole('checkbox',{name:'release/*'}).check()
  await page.getByRole('checkbox',{name:/archiv/}).check()
  await page.getByRole('button',{name:'Testfälle prüfen'}).click()
  await expect(page.getByText(/6 von 6 Testfällen bestanden/)).toBeVisible()
  await page.getByRole('button',{name:'Nächste Aufgabe'}).click()
  await expect(page.getByRole('button',{name:/2. Pfade/})).toHaveAttribute('aria-current','step')
})

test('dictation helps correct a single missing word without shifting the rest',async({page})=>{
  await page.goto('./#dictation/alltag-01')
  const transcript=lessons[0].listening
  const draft=page.getByRole('textbox',{name:'Dein Diktat'})
  await draft.fill(transcript.replace('gerade ',''))
  await page.getByRole('button',{name:'Diktat prüfen'}).click()
  await expect(page.getByRole('button',{name:/im Text ändern/})).toHaveCount(1)
  await draft.fill(transcript)
  await expect(page.getByText(/Alle Wörter stimmen/)).toBeVisible()
})

test('additional activities are accessible and fit a phone',async({page})=>{
  for(const name of ['workshop','pipelines','dictation','check']){
    await page.goto('./#'+name)
    await page.locator('main h1').waitFor()
    const {violations}=await new AxeBuilder({page}).analyze()
    expect.soft(violations.map(v=>[name,v.id,v.nodes[0].html])).toEqual([])
    expect.soft(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  }
})
