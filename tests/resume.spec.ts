import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { deck, findLesson } from '../src/content'
import { articles } from '../src/content/reader'
import { sqlExercises } from '../src/content/sql'
import { puzzles } from '../src/content/syntax'
import { yamlTasks } from '../src/content/yaml'
import { decode, initial, storageKey, type State } from '../src/learning'

async function openProgress(page:Page,state:State){
  await page.addInitScript(({key,data})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(data))
  },{key:storageKey,data:decode(JSON.stringify(state))})
  await page.goto('./#progress')
  await expect(page.getByRole('heading',{name:'Fortschritt',exact:true})).toBeVisible()
}

const back=(page:Page)=>page.getByRole('navigation',{name:'Hauptmenü'}).getByRole('link',{name:'Fortschritt'}).click()

test('resume the actual lesson, reader and lab drafts on a phone',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  const s=initial()
  const lesson=findLesson('code-02')!
  const article=articles.find(a=>a.id==='messwerte')!
  const other=articles.find(a=>a.id==='barrierefrei')!
  const sql=sqlExercises.at(-1)!
  const yaml=yamlTasks.at(-1)!
  const summary='Im Team wurde diskutiert, wie sich die Wartezeit messen lässt.'
  s.drafts[lesson.id]='Ich würde den Vorschlag noch einmal mit dem Team besprechen.'
  s.reader={
    [article.id]:{draft:summary,pinned:[],readDay:'2026-01-11',best:6,
      responses:article.questions.map(q=>({choice:q.correct,paragraph:q.paragraph}))},
    [other.id]:{draft:'',pinned:[],responses:[{choice:0,paragraph:1}]},
    hof:{draft:'',pinned:[0],responses:[]},
  }
  s.sql={
    [sqlExercises[0].id]:{query:sqlExercises[0].starter},
    [sql.id]:{query:'SELECT 42 AS entwurf'},
  }
  s.yaml={
    [yamlTasks[0].id]:{source:yamlTasks[0].starter},
    [yaml.id]:{source:'# Mein Entwurf\n'+yaml.starter,comment:'Im Fehlerfall brauchen wir das Protokoll.'},
  }
  await openProgress(page,s)
  const work=page.getByRole('region',{name:'Weiterarbeiten'})
  await expect(work).toBeVisible()
  await expect(work.getByRole('link')).toHaveCount(5)
  await expect(work.getByRole('link',{name:article.title})).toContainText('Kurzfassung fortsetzen')
  await expect(work.getByRole('link',{name:other.title})).toContainText('Frage 2 von 3')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])

  await work.getByRole('link',{name:'Bearbeiten',exact:true}).click()
  await expect(page.getByRole('textbox',{name:'Dein Text',exact:true})).toHaveValue(s.drafts[lesson.id])
  await back(page)
  await work.getByRole('link',{name:other.title}).click()
  await expect(page.getByRole('heading',{name:other.questions[1].prompt})).toBeVisible()
  await back(page)
  await work.getByRole('link',{name:article.title}).click()
  await expect(page.getByRole('textbox',{name:'Deine Kurzfassung'})).toHaveValue(summary)
  await back(page)
  await work.getByRole('link',{name:sql.title}).click()
  await expect(page.getByRole('textbox',{name:'Deine SQL-Abfrage'})).toHaveValue(s.sql[sql.id].query)
  await back(page)
  await work.getByRole('link',{name:yaml.title}).click()
  await expect(page.getByRole('textbox',{name:'Deine Pipeline'})).toHaveValue(s.yaml[yaml.id].source)
  await expect(page.getByRole('textbox',{name:'Eigene Erklärung'})).toHaveValue(s.yaml[yaml.id].comment!)
})

test('reviews count only due items and open them even outside the preferred track',async({page})=>{
  const s=initial()
  const card=deck.at(-1)!
  const puzzle=puzzles.find(p=>p.id==='azure-05')!
  const lesson=findLesson('azure-04')!
  const due={level:1,due:1,day:'2026-01-01'}
  const later={...due,due:4102444800000}
  s.focus='alltag'
  s.reviews={[card.id]:{level:1,due:due.due},[deck[0].id]:{level:1,due:later.due}}
  s.syntax={[puzzle.id]:due,'alltag-01':later}
  s.shadow={'code-02':due,'alltag-01':later}
  s.missed[lesson.id+'/grammar']=true
  await openProgress(page,s)
  const reviews=page.getByRole('region',{name:'Fehler und Wiederholungen'})
  await expect(reviews.getByText('1 fällig')).toHaveCount(3)
  await reviews.getByRole('link',{name:'Karteikarten'}).click()
  await expect(page.getByRole('heading',{name:card.en})).toBeVisible()
  await back(page)
  await reviews.getByRole('link',{name:'Satzbau'}).click()
  await expect(page.getByRole('heading',{name:puzzle.en})).toBeVisible()
  await back(page)
  await reviews.getByRole('link',{name:'Sprechtraining'}).click()
  await expect(page.getByRole('combobox',{name:'Thema zum Nachsprechen'})).toHaveValue('code-02')
  await back(page)
  await reviews.getByRole('link',{name:lesson.title}).click()
  await expect(page).toHaveURL(/#drill\/azure-04\/grammar$/)
  await expect(page.getByRole('textbox',{name:'Lücke'})).toBeVisible()
})
