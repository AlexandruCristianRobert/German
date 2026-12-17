import { test,expect,type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { yamlTasks } from '../src/content/yaml'
import { initial, storageKey, type State } from '../src/learning'

const [first]=yamlTasks
const editor=(page:Page)=>page.getByRole('textbox',{name:'Deine Pipeline'})
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const saved=(page:Page):Promise<State>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),storageKey)
async function audit(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}
async function solve(page:Page,i:number){
  const task=yamlTasks[i]
  await editor(page).fill(task.solution)
  await editor(page).press('Control+Enter')
  await expect(page.getByRole('heading',{name:task.cases.length+' von '+task.cases.length+' Tests bestanden'})).toBeVisible()
  await button(page,'Zum Kommentar').click()
  const note=page.getByRole('group',{name:'Satzteile für den Kommentar'})
  for(const part of task.german.parts)await note.getByRole('button',{name:part,exact:true}).click()
  await button(page,'Kommentar prüfen').click()
  await expect(page.getByText('Pipeline und Kommentar geschafft!')).toBeVisible()
}

test('repair YAML with line diagnostics and test new pushes before completing a German explanation',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto('./#courses/azure')
  await page.getByRole('link',{name:/YAML-Werkstatt/}).click()
  await expect(page).toHaveURL(/#yaml\/branch-filter$/)
  const code=editor(page)
  await expect(code).toHaveValue(first.starter)
  await audit(page)
  const bad=first.starter.replace('steps:','stops:')
  await code.fill(bad)
  await code.press('Control+Enter')
  await expect(page.getByRole('alert')).toContainText('Zeile 4')
  await expect(page.getByRole('alert')).toBeFocused()
  await button(page,'Zeile auswählen').click()
  const selection=()=>code.evaluate((el:HTMLTextAreaElement)=>el.value.slice(el.selectionStart,el.selectionEnd))
  expect(await selection()).toBe('stops:')
  await button(page,'Einrücken').click()
  await expect(code).toHaveValue(bad.replace('stops:','  stops:'))
  await button(page,'Ausrücken').click()
  await expect(code).toHaveValue(bad)
  await code.fill(first.starter)
  await button(page,'YAML prüfen').click()
  await expect(page.getByText('Abweichung',{exact:true}).first()).toBeVisible()
  await page.getByText('Eigenen Push simulieren').click()
  await page.getByRole('textbox',{name:'Branchname'}).fill('release/v2')
  await expect(page.locator('.yaml-trial [role="status"] strong')).toHaveText('Kein Start')
  await audit(page)
  await code.fill(first.solution)
  await button(page,'YAML prüfen').click()
  await button(page,'Zum Kommentar').click()
  expect((await saved(page)).days).toEqual({})
  await button(page,first.german.parts[1]).click()
  for(const part of [first.german.parts[0],...first.german.parts.slice(2)])await button(page,part).click()
  await button(page,'Kommentar prüfen').click()
  await expect(page.getByText('Prüfe Teil 1.')).toBeVisible()
  await button(page,'Ab hier korrigieren').click()
  await button(page,first.german.parts[0]).click()
  await button(page,'YAML prüfen').click()
  await expect(button(page,'YAML prüfen')).toBeEnabled()
  await expect(button(page,first.german.parts[0])).toBeDisabled()
  for(const part of first.german.parts.slice(1))await button(page,part).click()
  await button(page,'Kommentar prüfen').click()
  const comment=page.getByRole('textbox',{name:'Eigene Erklärung'})
  await comment.fill('Nur diese Branches lösen die Prüfung aus.')
  await audit(page)
  await page.reload()
  await expect(code).toHaveValue(first.solution)
  await expect(comment).toHaveValue('Nur diese Branches lösen die Prüfung aus.')
  await solve(page,0)
  expect(Object.values((await saved(page)).days)).toEqual([1])
})

test('simulate all six YAML tasks, job timing and failure branches offline',async({page,context})=>{
  const posts:string[]=[]
  page.on('request',req=>{if(req.method()==='POST')posts.push(req.url())})
  await page.goto('./#pipelines')
  if(process.env.STATIC_TEST){
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBeTruthy()
    await context.setOffline(true)
    await page.reload()
  }
  await page.getByRole('link',{name:'YAML selbst schreiben und testen'}).click()
  for(const [i,task] of yamlTasks.entries()){
    if(i>0)await page.getByRole('link',{name:'Nächste Aufgabe'}).click()
    await expect(editor(page)).toHaveValue(task.starter)
    await solve(page,i)
  }
  await expect(page.getByText('Heute 6 von 6 gelöst')).toBeVisible()
  await page.getByText('Laufzeiten und Fehler simulieren').click()
  const chart=page.locator('.yaml-chart')
  await expect(chart).toContainText('Alarm · Übersprungen')
  await page.getByRole('combobox',{name:/Welcher Auftrag/}).selectOption('Export')
  await expect(chart).toContainText('Alarm · 7–8 Min.')
  await page.getByRole('slider',{name:'Dauer von Suche'}).press('End')
  await expect(chart).toContainText('Alarm · 15–16 Min.')
  await audit(page)
  expect(Object.values((await saved(page)).days)).toEqual([6])
  expect(posts).toEqual([])
  if(process.env.STATIC_TEST)await expect(page.getByText('YAML mit KI besprechen')).toHaveCount(0)
})

test('YAML tutor draft stays local until reviewed and sent and contains no neighboring drafts',async({page})=>{
  test.skip(!!process.env.STATIC_TEST,'Local tutor only')
  const s=initial()
  s.yaml={
    [first.id]:{source:first.solution,comment:'Mein Kommentar zur Inventur.'},
    'path-filter':{source:'anderer Test',comment:'nicht freigegeben'},
  }
  const requests:{mode:string;lesson:string;messages:{text:string}[]}[]=[]
  await page.route('**/api/tutor',async r=>{
    requests.push(r.request().postDataJSON())
    await r.fulfill({json:{reply:'Wann läuft die Bestandsprüfung?',correction:'',explanation:''}})
  })
  await page.goto('./')
  await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[storageKey,JSON.stringify(s)])
  await page.reload()
  await page.goto('./#yaml/branch-filter')
  await page.getByRole('link',{name:'YAML mit KI besprechen'}).click()
  await button(page,'YAML-Frage einsetzen').click()
  expect(requests).toEqual([])
  await button(page,'Senden').click()
  await expect(page.getByText('Wann läuft die Bestandsprüfung?')).toBeVisible()
  expect(requests[0]).toMatchObject({mode:'azure',lesson:first.lesson})
  const text=requests[0].messages[0].text
  expect(text).toContain(first.solution)
  expect(text).toContain('Mein Kommentar zur Inventur.')
  expect(text).not.toContain('nicht freigegeben')
  await page.getByRole('link',{name:'Zurück zur YAML-Werkstatt'}).click()
  await expect(editor(page)).toHaveValue(first.solution)
})
