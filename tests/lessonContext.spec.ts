import { expect, test } from '@playwright/test'
import { findLesson, lessons, skills } from '../src/content'
import { yamlTasks } from '../src/content/yaml'
import { relatedYaml, yamlIds } from '../src/yamlTypes'

test('the lightweight YAML index matches all task IDs, titles and lesson associations',()=>{
  expect(yamlIds).toEqual(yamlTasks.map(t=>t.id))
  expect(new Set(yamlIds).size).toBe(6)
  for(const task of yamlTasks)expect(findLesson(task.lesson)?.lab).toBeDefined()
  for(const lesson of lessons){
    const expected=yamlTasks.filter(task=>task.lesson===lesson.id).map(({id,lesson,title})=>({id,lesson,title}))
    expect(relatedYaml(lesson.id)).toEqual(expected)
  }
})

test('standalone writing and speaking reveal the source material without losing a draft',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  const context=page.getByText('Situation nachlesen',{exact:true})
  const transcript=page.getByText('Transkript anzeigen',{exact:true})
  const writing=findLesson('azure-14')!
  const editor=page.getByRole('textbox',{name:'Dein Text'})
  await page.goto('./#drill/azure-14/writing')
  await editor.fill('Die Zahl der fehlgeschlagenen Anfragen ist gestiegen.')
  await expect(page.locator('audio')).toHaveCount(0)
  await context.press('Enter')
  await expect(page.getByText(writing.reading)).toBeVisible()
  await expect(page.locator('pre code')).toHaveText(writing.lab!.code)
  await expect(page.locator('audio')).toHaveAttribute('src',/azure-14-listening\.mp3$/)
  await transcript.click()
  await expect(page.getByText(writing.listening)).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await context.click()
  await expect(page.locator('audio')).toHaveCount(0)
  await expect(editor).toHaveValue('Die Zahl der fehlgeschlagenen Anfragen ist gestiegen.')

  const speaking=findLesson('azure-08')!
  await page.goto('./#lesson/azure-08/speaking')
  await expect(page.getByText(speaking.speaking.task)).toBeVisible()
  await context.click()
  await expect(page.getByText(speaking.reading)).toBeVisible()
  await transcript.click()
  await expect(page.getByText(speaking.listening)).toBeVisible()
  await page.getByRole('navigation',{name:'Aufgaben'}).getByRole('button',{name:skills.reading}).click()
  await expect(context).toHaveCount(0)
})

test('each standalone lab links to its YAML exercises and shows the code only once',async({page})=>{
  await page.setViewportSize({width:320,height:740})
  for(const id of ['azure-01','azure-05','azure-06','azure-08']){
    const lesson=findLesson(id)!
    await page.goto('./#drill/'+id+'/lab')
    await expect(page.locator('main h1')).toHaveText(lesson.title)
    await page.getByText('Situation nachlesen',{exact:true}).click()
    await expect(page.getByText(lesson.reading)).toBeVisible()
    await expect(page.locator('pre code')).toHaveText(lesson.lab!.code)
    const tasks=yamlTasks.filter(task=>task.lesson===id)
    await expect(page.locator('main a[href^="#yaml/"]')).toHaveCount(tasks.length)
    for(const task of tasks){
      await expect(page.getByRole('link',{name:'YAML-Werkstatt · '+task.title,exact:true})).toHaveAttribute('href','#yaml/'+task.id)
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    if(tasks.length){
      const task=tasks[tasks.length-1]
      await page.getByRole('link',{name:'YAML-Werkstatt · '+task.title,exact:true}).press('Enter')
      await expect(page.getByRole('heading',{name:task.title,exact:true})).toBeVisible()
    }
  }
})
