import {test, expect, type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {practiceIndex} from '../src/practiceIndex'
import {initial,storageKey,type State} from '../src/learning'
import {deck,findLesson} from '../src/content'

const search=(p:Page)=>p.getByRole('searchbox',{name:'Übungen durchsuchen'})
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const saved=(page:Page):Promise<State>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),storageKey)
async function accessible(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}

test('exercise search restores results and points at the chosen technical task',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto('./#home')
  await page.getByRole('link',{name:'Übungen suchen'}).click()
  const items=page.locator('.finder-open')
  await expect(items).toHaveCount(12)
  await accessible(page)
  await button(page,'Python').press('Enter')
  await expect(search(page)).toBeFocused()
  await expect(search(page)).toHaveValue('Python')
  await page.getByRole('combobox',{name:'Übungsform'}).selectOption('workshop')
  await expect(items).toHaveCount(1)
  await expect(items).toHaveAttribute('href','#workshop/code-07')
  await items.press('Enter')
  await expect(page.getByRole('heading',{name:'Die Sperrliste'})).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading',{name:'Die Sperrliste'})).toBeVisible()
  await page.goBack()
  await expect(search(page)).toHaveValue('Python')
  await expect(items).toBeFocused()
  await expect(page).toHaveURL(/#ueben$/)
  await search(page).fill('etwas-unbekanntes')
  await expect(page.getByText('Keine passende Übung')).toBeVisible()
  await button(page,'Alle Übungen anzeigen').click()
  await expect(search(page)).toHaveValue('')
  await page.getByRole('combobox',{name:'Übungsform'}).selectOption('pipelines')
  await page.getByRole('link',{name:/Ein grüner Lauf/}).click()
  await expect(page.getByRole('heading',{name:'Ein grüner Lauf ohne Bericht?'})).toBeVisible()
  await page.getByRole('navigation',{name:'Aufgaben im Pipeline-Labor'}).getByRole('button').nth(1).click()
  await expect(page).toHaveURL(/#pipelines\/paths$/)
  await page.reload()
  await expect(page.getByRole('navigation',{name:'Aufgaben im Pipeline-Labor'}).getByRole('button').nth(1)).toHaveAttribute('aria-current','step')
})

test('pin search results, return from Heute and unpin with an accessible focus target',async({page})=>{
  await page.setViewportSize({width:320,height:780})
  await page.goto('./#ueben/azure')
  await expect(page.getByRole('combobox',{name:'Lernpfad'})).toHaveValue('azure')
  const azure=practiceIndex.filter(item=>item.track==='azure')
  await expect(page.getByRole('status')).toHaveText(azure.length+' Übungen')
  await button(page,'Mehr anzeigen').click()
  await expect(page.locator('.finder-open').nth(12)).toBeFocused()
  await expect(page.locator('.finder-item')).toHaveCount(24)
  const pins=page.locator('.finder-pin')
  const ids:string[]=[]
  for(const n of [0,2,4,12]){
    const link=await page.locator('.finder-open').nth(n).getAttribute('href')
    ids.unshift(practiceIndex.find(i=>i.href===link)!.id)
    await pins.nth(n).click()
    await expect(pins.nth(n)).toHaveAttribute('aria-pressed','true')
  }
  expect((await saved(page)).pinnedTasks).toEqual(ids)
  await page.getByRole('link',{name:'Heute',exact:true}).click()
  await page.reload()
  const shortcuts=page.locator('.pinned-home .saved-shortcut')
  await expect(shortcuts).toHaveCount(3)
  await expect(shortcuts.first()).toHaveAttribute('href',practiceIndex.find(i=>i.id===ids[0])!.href)
  await accessible(page)
  await page.getByRole('link',{name:'Alle (4)'}).click()
  await expect(pins).toHaveCount(4)
  for(let i=3;i>=0;i--){
    await pins.first().press('Enter')
    await expect(pins).toHaveCount(i)
    if(i>0)await expect(pins.first()).toBeFocused()
  }
  await expect(page.getByRole('button',{name:'Angeheftet (0)'})).toBeFocused()
  await expect(page.getByText('Noch nichts angeheftet')).toBeVisible()
  expect((await saved(page)).days).toEqual({})
})

test('home prioritizes reviews before paths on mobile and dimensions fit local and hosted variants',async({page})=>{
  const s=initial()
  s.focus='alltag'
  const other=deck.find(c=>c.lesson.track==='code')!
  s.recall={[other.id]:{day:'2026-03-26',independent:true}}
  s.syntax={'azure-03':{due:1,level:0,day:'2026-03-26'}}
  s.reviews={[other.id]:{due:1,level:0}}
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[storageKey,JSON.stringify(s)])
  await page.goto('./#home')
  await expect(page.getByRole('link',{name:/Karteikarten 1 fällig/})).toBeVisible()
  await expect(page.getByRole('link',{name:/Wörter im Satz 0 geübt/})).toBeVisible()
  for(const width of [320,360,375,660,768,821,950,1030,1031,1060,1120,1366]){
    await page.setViewportSize({width,height:810})
    await expect(page.locator('.today-mobile')).toHaveCount(width<=1030?1:0)
    await page.evaluate(()=>document.fonts.ready)
    const result=await page.evaluate(()=>{
      const pos=(selector:string)=>document.querySelector(selector)!.getBoundingClientRect()
      return {scroll:document.documentElement.scrollWidth,logoHeight:pos('.logo').height,levelHeight:pos('.level').height,
        headerRight:pos('.tools').right,above:pos('.recap').top<pos('.paths').top}
    })
    expect(result.scroll,String(width)).toBeLessThanOrEqual(width)
    expect(result.headerRight,String(width)).toBeLessThanOrEqual(width)
    expect(result.logoHeight,String(width)).toBeLessThan(44)
    expect(result.levelHeight,String(width)).toBeLessThan(43)
    if(width<=1030)expect(result.above).toBe(true)
  }
  await page.getByRole('link',{name:'Wiederholen 1'}).click()
  await expect(page.getByRole('region',{name:'Fehler und Wiederholungen'}).getByRole('link',{name:/Satzbau/})).toBeVisible()
})

test('finder and pinned exercises work when the hosted build is offline',async({page,context})=>{
  test.skip(!process.env.STATIC_TEST,'Static app only')
  await page.goto('./#home')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link',{name:'Übungen finden'}).click()
  await search(page).fill('CI/CD')
  await page.getByRole('combobox',{name:'Übungsform'}).selectOption('yaml')
  await expect(page.locator('.finder-open')).toHaveCount(6)
  await page.locator('.finder-pin').last().click()
  await page.getByRole('link',{name:'Heute',exact:true}).click()
  await page.reload()
  await page.locator('.saved-shortcut').click()
  await expect(page).toHaveURL(/#yaml\/diagnostics$/)
  await expect(page.getByRole('textbox',{name:'Deine Pipeline'})).toBeVisible()
})

test('all search targets open their own exercise on a narrow phone while offline',async({page,context})=>{
  test.skip(!process.env.STATIC_TEST,'Static app only')
  test.setTimeout(120000)
  await page.setViewportSize({width:320,height:780})
  const errors:string[]=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto('./#ueben')
  await expect(page.getByRole('status')).toHaveText(practiceIndex.length+' Übungen')
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  for(const entry of practiceIndex){
    const id=entry.id.split(':')[1]
    const lesson=findLesson(id)
    await page.goto('./'+entry.href)
    const main=page.getByRole('main')
    if(entry.kind==='syntax'||entry.kind==='context'){
      const step=entry.kind==='syntax'?'grammar':'words'
      await expect(main.locator('a[href="#lesson/'+id+'/'+step+'"]'),entry.id).toBeVisible()
    }else if(entry.kind==='shadow'){
      await expect(main.getByRole('combobox',{name:'Thema zum Nachsprechen'})).toHaveValue(id)
    }else if(entry.kind==='sql'){
      await expect(main.getByRole('combobox',{name:'SQL-Aufgabe'})).toHaveValue(id)
    }else{
      const name=entry.kind==='dictation'||entry.kind==='writing'?lesson!.title:entry.title
      await expect(main.getByRole('heading',{name,exact:true}).first(),entry.id).toBeVisible()
      if(entry.kind==='writing')await expect(main.getByRole('textbox',{name:'Dein Text',exact:true})).toBeVisible()
    }
    if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push(entry.id+' overflow')
  }
  expect(errors).toEqual([])
})
