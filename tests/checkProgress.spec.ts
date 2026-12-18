import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { checkItems } from '../src/check'
import { findLesson } from '../src/content'
import { transferItems } from '../src/content/checkPractice'
import { initial, storageKey, type State } from '../src/learning'

async function withScore(page:Page, wrong:number[]){
  const answers=checkItems.map((item,i)=>wrong.includes(i+1)?(item.answer+1)%3:item.answer)
  const state={...initial(),check:{answers,day:'2025-01-01'}}
  await page.goto('./')
  await page.evaluate(({state,storageKey})=>localStorage.setItem(storageKey,JSON.stringify(state)),{state,storageKey})
  await page.reload()
  await page.goto('./#check')
  await expect(page.getByRole('heading',{name:(9-wrong.length)+' von 9 richtig'})).toBeVisible()
}

const read=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!) as State,storageKey)
test.beforeEach(async({page})=>{
  await page.setViewportSize({width:320,height:740})
})

test('resume a first attempt, open accessible transcripts, then abort a resumed retake without erasing results',async({page})=>{
  await page.goto('./#check/5')
  await expect(page).toHaveURL(/#check$/)
  for(const [i,q] of checkItems.entries()){
    if(i===2){
      await page.reload()
      await page.getByRole('button',{name:'Mit Transkript lösen'}).click()
      await page.reload()
      await expect(page.getByText(findLesson(q.audio!)!.listening)).toBeVisible()
    }
    await page.getByRole('button',{name:q.options[q.answer]}).click()
    await page.getByRole('button',{name:i===8?'Auswertung':'Weiter',exact:true}).click()
  }
  await expect(page.getByRole('heading',{name:'9 von 9 richtig'})).toBeVisible()
  await expect(page.getByText('Mit Transkript bearbeitet · 1 von 3 Höraufgaben')).toBeVisible()
  const scored=await read(page)
  expect(scored.check?.withText).toEqual([3])
  await page.getByRole('button',{name:'Check wiederholen'}).click()
  await page.locator('.choice').last().click()
  await page.getByRole('button',{name:'Weiter'}).click()
  await page.reload()
  await expect(page.getByText('Aufgabe 2 von 9')).toBeVisible()
  await page.getByRole('button',{name:/Wiederholung abbrechen/}).click()
  await expect(page.getByRole('heading',{name:'9 von 9 richtig'})).toBeVisible()
  expect(await read(page)).toEqual(scored)
})

test('all nine new examples work, with streaming audio, accessible cues and separate first-attempt credit',async({page})=>{
  await withScore(page,[3])
  await page.getByRole('link',{name:'Neue Beispiele üben'}).click()
  const seen=new Set<number>()
  for(let turn=0;turn<9;turn++){
    const input=page.getByRole('textbox',{name:'Fehlende Wörter'})
    await expect(input).toBeVisible()
    const n=Number(page.url().split('/').pop())
    seen.add(n)
    const q=transferItems[n-1]
    await expect(page.getByText(q.prompt)).toBeVisible()
    if(q.audio){
      await expect(page.locator('audio')).toHaveAttribute('src',new RegExp(q.audio+'-listening.mp3$'))
      await expect.poll(()=>page.locator('audio').evaluate(audio=>(audio as HTMLAudioElement).duration)).toBeGreaterThan(1)
    }
    if(!turn){
      expect(n).toBe(3)
      await page.getByRole('button',{name:'Transkript als Hilfe öffnen'}).press('Enter')
      await expect(page.getByText(findLesson(q.audio!)!.listening)).toBeVisible()
      await page.reload()
      await expect(input).toBeVisible()
      const audit=await new AxeBuilder({page}).include('main').analyze()
      expect(audit.violations.map(v=>v.id)).toEqual([])
    }
    if(n===2){
      await input.fill('Testeingabe')
      await input.press('Enter')
      await expect(page.getByRole('alert')).toContainText('Noch nicht ganz')
      await page.getByRole('button',{name:'Tipp zeigen'}).click()
      await expect(page.getByText(q.hint)).toBeVisible()
      await page.getByRole('button',{name:'Lösung zeigen'}).click()
      expect((await read(page)).check?.practice?.[2].mark).toBe('help')
    }
    if(n===4){
      await input.fill('w')
      await page.getByRole('button',{name:'ä einfügen',exact:true}).click()
      await input.pressSequentially('ren')
    }else{
      await input.fill(q.answers.at(-1)!.toUpperCase())
    }
    await input.press('Enter')
    await expect(page.locator('#example-result')).toContainText(q.why)
    await expect(page.locator('#example-result')).toBeFocused()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    await page.getByRole('link',{name:turn===8?'Zurück zum Ergebnis':'Nächstes Beispiel'}).click()
  }
  expect(seen.size).toEqual(9)
  await expect(page.getByText('7 auf Anhieb',{exact:true})).toBeVisible()
  await expect(page.getByText('2 nach Korrektur oder mit Hilfe')).toBeVisible()
  const state=await read(page)
  expect(Object.values(state.days)).toEqual([9])
  expect(state.check?.practice?.[2].mark).toBe('supported')
  expect(state.check?.practice?.[3].mark).toBe('supported')
  expect(JSON.stringify(state)).not.toContain('Testeingabe')
})

test('a recommended drill and the daily plan share a transfer cue, passing it removes the recommendation',async({page})=>{
  await withScore(page,[1])
  await page.goto('./#plan')
  await page.getByRole('button',{name:/Aus dem Kurzcheck/}).click()
  await expect(page.getByText(checkItems[0].cue)).toBeVisible()
  await page.goto('./#check')
  await page.getByRole('link',{name:'Jetzt üben'}).click()
  await expect(page.getByText(checkItems[0].cue)).toBeVisible()
  await expect(page.getByRole('link',{name:'Zum Kurzcheck'})).toBeVisible()
  const lesson=findLesson('alltag-01')!
  await page.getByRole('textbox',{name:'Lücke'}).fill(lesson.grammar.answers[0])
  await page.getByRole('button',{name:/prüfen/i}).click()
  await page.getByRole('button',{name:'Weiter',exact:true}).click()
  await page.getByRole('link',{name:'Zur Auswertung'}).click()
  await expect(page.getByRole('heading',{name:'8 von 9 richtig'})).toBeVisible()
  await expect(page.getByRole('link',{name:'Jetzt üben'})).toHaveCount(0)
})
