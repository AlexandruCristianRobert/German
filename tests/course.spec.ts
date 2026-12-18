import {test, expect, type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {courses, stepPath} from '../src/courseLogic'
import {findLesson} from '../src/content'
import {radioById} from '../src/content/radio'
import {sqlExercises} from '../src/content/sql'
import {initial, storageKey, type State} from '../src/learning'

test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}})
const saved=(page:Page):Promise<State>=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),storageKey)
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const link=(page:Page,name:string)=>page.getByRole('link',{name,exact:true})
const next=(page:Page)=>page.locator('main').getByRole('link',{name:/Im Kurs weiter|Zum Rückblick/})
const quiz=findLesson('alltag-01')!.read
const phrase='Ich kenne mich in dieser Abteilung noch kaum aus. Wo findet die Besprechung statt?'
const slug='#kurs/mix/alltag-1'
async function audit(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}

test('complete a guided chapter, save a transfer sentence, recall and revisit a mistake',async({page})=>{
  await page.setViewportSize({width:320,height:780})
  await page.goto('./#home')
  await page.getByRole('link',{name:/B2-Kurs entdecken/}).first().click()
  await expect(page.locator('.course-total')).toHaveText('0 von 72 Übungen')
  await audit(page)
  await page.locator('.course-phrase .icon').click()
  await expect.poll(()=>page.locator('.course-phrase audio').evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(.1)
  await link(page,'Kapitel starten').press('Enter')
  await expect(page.locator('.course-strip')).toContainText('Aufgabe 1 von 4')
  await page.locator('.choice').filter({hasText:quiz.choices[(quiz.correct+1)%3]}).click()
  await expect(next(page)).toHaveAttribute('href',slug+'/2')
  await audit(page)
  await next(page).click()
  for(let i=0;i<6;i++){
    await button(page,'Antwort zeigen').click()
    await page.getByRole('button',{name:/^Gewusst/}).click()
  }
  await next(page).click()
  await button(page,'Audio starten').click()
  await button(page,'Audio pausieren').click()
  for(const [i,q] of radioById('markt')!.questions.entries()){
    await page.getByRole('group',{name:'Frage auswählen'}).getByRole('button').nth(i).click()
    await page.getByRole('radio',{name:q.options[q.correct]}).check()
  }
  await button(page,'Antworten prüfen').click()
  await next(page).click()
  await expect(page.locator('.course-strip')).toContainText('Aufgabe 4 von 4')
  await button(page,'Ich habe laut geantwortet').click()
  for(const box of await page.locator('.exercise input[type=checkbox]').all())await box.check()
  await button(page,'Selbstcheck abschließen').click()
  await expect(next(page)).toHaveAttribute('href',slug+'/ziel')
  await next(page).click()
  await expect(page.locator('main h1')).toHaveText('Kapitel bearbeitet')
  await expect(page.locator('.course-item.review')).toHaveCount(1)
  await page.getByLabel('Deine Variante',{exact:true}).fill(phrase)
  await audit(page)
  await button(page,'Karte erstellen aus deiner Variante').click()
  await expect(page.getByRole('dialog').getByLabel('Beispielsatz',{exact:true})).toHaveValue(phrase)
  await page.keyboard.press('Escape')
  await link(page,'Meine Sätze').click()
  await page.reload()
  await page.getByText('Deine Variante zeigen').click()
  await expect(page.getByText(phrase)).toBeVisible()
  expect(Object.values((await saved(page)).days)).toEqual([4])
  await link(page,'Zur Kapitelübersicht').click()
  await expect(page.locator('.course-total')).toHaveText('4 von 72 Übungen')
  await page.getByRole('link',{name:'Noch üben (1)'}).click()
  await page.locator('.course-item').click()
  await page.reload()
  await expect(page.locator('.course-strip a').last()).toHaveAttribute('href',slug+'/ziel')
  await page.locator('.choice').filter({hasText:quiz.choices[quiz.correct]}).click()
  await next(page).click()
  await expect(page.locator('main h1')).toHaveText('Kapitel bearbeitet')
  await expect(page.locator('.course-item.review')).toHaveCount(0)
  await page.goto('./#home')
  await page.getByRole('link',{name:/B2-Kurs fortsetzen/}).first().click()
  await expect(page.locator('.course-lead h2')).toHaveText(courses.code[0].title)
  await expect(page.locator('.course-total')).toHaveText('4 von 72 Übungen')
})

test('skip then resume a SQL assignment and return to the course after the German review',async({page})=>{
  const task=sqlExercises.find(x=>x.id==='versand-preis')!
  await page.goto('./#kurs/code')
  await link(page,'Kapitel starten').click()
  await link(page,'Später').click()
  const sql=page.getByRole('textbox',{name:'Deine SQL-Abfrage'})
  await expect(sql).toHaveValue(task.starter)
  await expect(link(page,'Nächste Aufgabe')).toHaveCount(0)
  await sql.fill(task.solution)
  await page.goto('./#kurs')
  await expect(link(page,'Kapitel fortsetzen')).toHaveAttribute('href','#kurs/code/code-1/2')
  await link(page,'Kapitel fortsetzen').click()
  await expect(sql).toHaveValue(task.solution)
  await sql.press('Control+Enter')
  const answer=page.getByRole('textbox',{name:'Deutsche Formulierung ergänzen'})
  await answer.fill(task.german.answers[0])
  await answer.press('Enter')
  await expect(next(page)).toHaveAttribute('href','#kurs/code/code-1/3')
  await next(page).click()
  await expect(page.locator('.course-strip')).toContainText('Aufgabe 3 von 4')
  await link(page,'Zur Kapitelübersicht').click()
  await expect(page.locator('.course-total')).toHaveText('1 von 24 Übungen')
  await link(page,'Gemischt').click()
  await expect(page.locator('.course-total')).toHaveText('1 von 72 Übungen')
  await expect(page.locator('.course-item.practised')).toHaveCount(1)
  await page.goto('./#kurs/code/code-5')
  await link(page,'Meine Sätze').click()
  await expect(link(page,'Zur Kapitelübersicht')).toHaveAttribute('href','#kurs/code/code-5')
})

test('independent drills in another tab update the course without changing a learner’s position',async({page,context})=>{
  await page.goto('./'+slug)
  await expect(page.locator('.course-total')).toHaveText('0 von 72 Übungen')
  const other=await context.newPage()
  await other.goto('./#drill/alltag-01/reading')
  await other.locator('.choice').filter({hasText:quiz.choices[quiz.correct]}).click()
  await expect(page.locator('.course-total')).toHaveText('1 von 72 Übungen')
  await expect(link(page,'Kapitel fortsetzen')).toHaveAttribute('href',slug+'/2')
  await expect(page.locator('.course-item.practised')).toHaveCount(1)
  expect((await saved(page)).course).toBeUndefined()
  await link(page,'Kapitel fortsetzen').click()
  await expect(page.locator('.course-strip')).toContainText('Aufgabe 2 von 4')
  await expect(other.locator('.course-strip')).toHaveCount(0)
  expect(Object.values((await saved(other)).days)).toEqual([1])
})

test('course navigation protects an active or unsaved talk recording',async({page})=>{
  const url='./#kurs/mix/azure-6/4'
  await page.goto(url)
  await button(page,'Zum Vortrag').click()
  await page.getByRole('checkbox',{name:'Mit Aufnahme'}).check()
  await button(page,'Vortrag starten').click()
  await expect(button(page,'Beenden')).toBeVisible()
  await link(page,'Zur Kapitelübersicht').click()
  await link(page,'Später').click()
  await expect(button(page,'Beenden')).toBeVisible()
  await page.waitForTimeout(1250)
  await button(page,'Beenden').click()
  await expect(button(page,'Wiederholen')).toBeVisible()
  const dialogs:string[]=[]
  page.on('dialog',async d=>{dialogs.push(d.message());if(dialogs.length===1)await d.dismiss();else await d.accept()})
  await link(page,'Später').click()
  await expect(button(page,'Wiederholen')).toBeVisible()
  await link(page,'Zur Kapitelübersicht').click()
  await expect(page.locator('.course-lead h2')).toHaveText(courses.azure[5].title)
  expect(dialogs).toHaveLength(2)
})

test('an imported sentence alone is editable and cannot award completion',async({page})=>{
  await page.goto('./#home')
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[storageKey,JSON.stringify({...initial(),courseSentences:{'alltag-1':phrase}})])
  await page.goto('./'+slug+'/ziel')
  await page.reload()
  await expect(page.locator('.course-done h1')).toHaveText('Deine Formulierung')
  await expect(link(page,'Kapitel fortsetzen')).toHaveAttribute('href',slug+'/1')
  const edit=page.getByLabel('Deine Variante',{exact:true})
  await expect(edit).toHaveValue(phrase)
  await edit.clear()
  await edit.fill('Meine neue Variante.')
  await expect(edit).toHaveValue('Meine neue Variante.')
})

test('all 72 activities mount on a small phone, also offline on the installed site',async({page,context})=>{
  test.setTimeout(150000)
  await page.setViewportSize({width:320,height:700})
  await page.goto('./#home')
  if(process.env.STATIC_TEST){
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBeTruthy()
    await context.setOffline(true)
    await page.reload()
  }
  const failures:string[]=[]
  page.on('pageerror',err=>failures.push(err.message))
  for(const c of courses.mix){
    for(const [i,task] of c.steps.entries()){
      await page.goto('./'+stepPath('mix',c,i))
      await expect(page.locator('.course-strip')).toContainText(task.title)
      await expect(page.locator('.guided-view main h1'),task.path).toBeVisible()
      await page.evaluate(()=>document.fonts.ready.then(()=>true))
      if(await page.evaluate(()=>document.documentElement.scrollWidth>320))failures.push(task.path)
    }
  }
  expect(failures).toEqual([])
  expect((await saved(page)).days).toEqual({})
})
