import { expect, test, type Page } from '@playwright/test'
import { byTrack, tracks } from '../src/content'

const search = (page:Page)=>page.getByRole('searchbox',{name:'Lektionen durchsuchen'})
const finder = (page:Page)=>page.getByRole('link',{name:'Übungen finden',exact:true})
const tabs = (page:Page)=>page.getByRole('navigation',{name:'Lernpfad wählen'})

test('Back restores the filtered catalogue, scroll offset and clicked lesson without sharing search text',async({page})=>{
  await page.setViewportSize({width:840,height:600})
  await page.goto('./#courses/azure')
  const rows=page.locator('main a[href^="#lesson/azure-"]')
  await expect(rows).toHaveCount(byTrack('azure').length)
  await expect(finder(page)).toHaveAttribute('href','#ueben/azure')
  const term='  TeSt  '
  await search(page).fill(term)
  const count=await rows.count()
  expect(count).toBeGreaterThan(3)
  expect(count).toBeLessThan(byTrack('azure').length)
  const last=rows.last()
  const title=await last.getByRole('heading').innerText()
  await page.evaluate(async()=>{await document.fonts.ready})
  await last.scrollIntoViewIfNeeded()
  const y=await page.evaluate(()=>window.scrollY)
  expect(y).toBeGreaterThan(100)
  await last.click()
  await expect(page.locator('main h1')).toHaveText(title)
  await page.goBack()
  await expect(page).toHaveURL(/#courses\/azure$/)
  await expect(tabs(page).getByRole('link',{name:tracks.azure.title})).toHaveAttribute('aria-current','page')
  await expect(search(page)).toHaveValue(term)
  await expect(rows).toHaveCount(count)
  await expect(last).toBeFocused()
  await expect.poll(async()=>Math.abs(await page.evaluate(()=>window.scrollY)-y)).toBeLessThan(3)

  await page.getByRole('navigation',{name:'Hauptmenü'}).getByRole('link',{name:'Lektionen'}).click()
  await expect(finder(page)).toHaveAttribute('href','#ueben')
  await tabs(page).getByRole('link',{name:tracks.azure.title}).click()
  await expect(finder(page)).toHaveAttribute('href','#ueben/azure')
  await expect(search(page)).toHaveValue('')
})

test('keyboard navigation preserves the practice skill and active track on Back',async({page})=>{
  const [lesson]=byTrack('code')
  await page.goto('./#practice/reading')
  await expect(finder(page)).toHaveAttribute('href','#ueben')
  const code=tabs(page).getByRole('link',{name:tracks.code.title})
  await code.press('Enter')
  await expect(code).toHaveAttribute('aria-current','page')
  await expect(finder(page)).toHaveAttribute('href','#ueben/code')
  await search(page).fill(lesson.title)
  const link=page.locator('a[href="#drill/'+lesson.id+'/reading"]')
  await link.press('Enter')
  await expect(page.locator('main h1')).toHaveText(lesson.title)
  await page.goBack()
  await expect(page).toHaveURL(/#practice\/reading\/code$/)
  await expect(code).toHaveAttribute('aria-current','page')
  await expect(search(page)).toHaveValue(lesson.title)
  await expect(link).toBeFocused()
})

test('filtered dictation stays on the chosen track and can resume its unfinished lesson',async({page})=>{
  const prior=byTrack('azure')[2]
  await page.goto('./#lesson/'+prior.id)
  await expect(page.locator('main h1')).toHaveText(prior.title)
  for(const [route,lesson] of [
    ['courses/alltag',byTrack('alltag')[0]],
    ['practice/listening/code',byTrack('code')[0]],
    ['practice/listening/azure',prior],
  ] as const){
    await page.goto('./#'+route)
    const dictation=page.getByRole('link',{name:/Diktat/})
    await expect(dictation).toHaveAttribute('href','#dictation/'+lesson.id)
    await dictation.click()
    await expect(page.getByRole('combobox',{name:'Lernpfad'})).toHaveValue(lesson.track)
    await expect(page.getByRole('combobox',{name:'Lektion'})).toHaveValue(lesson.id)
  }
  await page.goto('./#practice/listening')
  await page.getByRole('link',{name:/Diktat/}).click()
  await expect(page.getByRole('combobox',{name:'Lektion'})).toHaveValue(prior.id)
})
