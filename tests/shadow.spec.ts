import {test, expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {shadow} from '../src/content/shadow'
import {storageKey,type State} from '../src/learning'

test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}})

test('listen at a slower speed, wait for the speaking pause and switch topic without exposing the text',async({page})=>{
  await page.setViewportSize({width:360,height:800})
  await page.goto('./#shadow/mix')
  const box=page.getByRole('combobox',{name:'Thema zum Nachsprechen'})
  const rate=page.getByRole('combobox',{name:'Sprechtempo'})
  await expect(box).toHaveValue('alltag-01')
  await expect(page.getByText(shadow['alltag-01'].lines[0])).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
  await rate.selectOption('0.75')
  await page.getByRole('button',{name:'Text ausblenden'}).click()
  await page.getByRole('button',{name:'Alle mit Pausen'}).click()
  await expect(page.getByText('Hör zu · Satz 1')).toBeVisible()
  expect(await page.locator('audio').evaluate((a:HTMLAudioElement)=>a.playbackRate)).toBe(.75)
  await expect(page.getByText('Jetzt nachsprechen · Satz 1')).toBeVisible({timeout:8000})
  await expect(page.getByText('1 von 3 gehört')).toBeVisible()
  await page.getByRole('button',{name:'Stopp',exact:true}).click()
  await expect(rate).toBeEnabled()
  await page.getByRole('link',{name:'Nächstes Thema'}).click()
  await expect(box).toHaveValue('code-01')
  await expect(rate).toHaveValue('0.75')
  await expect(page.getByText(shadow['code-01'].lines[0])).toHaveCount(0)
  await page.getByRole('link',{name:'Nächstes Thema'}).click()
  await expect(box).toHaveValue('azure-01')
})

test('practice without sound, self-assess and retain scheduled review and daily credit',async({page})=>{
  await page.goto('./#drill/code-02/speaking')
  await page.getByRole('link',{name:'Sprechtraining zur Lektion'}).click()
  await expect(page.getByText(shadow['code-02'].transfer)).toBeVisible()
  for(let i=0;i<2;i++){
    await page.getByText('Ohne Audio üben',{exact:true}).click()
    await page.getByRole('checkbox',{name:/alle drei Sätze/}).check()
    await page.getByRole('checkbox',{name:/eigene Antwort/}).check()
    await page.getByRole('button',{name:'Noch unsicher'}).click()
    await expect(page.getByText('Sprechtraining abgeschlossen')).toBeVisible()
    await page.reload()
  }
  const state:State=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),storageKey)
  expect(state.shadow?.['code-02'].level).toBe(0)
  expect(Object.values(state.days)).toEqual([1])
})

test('compare one recorded sentence in sequence, keep it per line, discard it on leaving',async({page})=>{
  const posts:string[]=[]
  page.on('request',req=>{if(req.method()==='POST')posts.push(req.url())})
  await page.goto('./#shadow/alltag-01')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  const group=page.getByRole('group',{name:'Eigene Aufnahme'})
  await button('Aufnehmen').click()
  await expect(group.getByText('1 / 30 s',{exact:true})).toBeVisible()
  await expect(button('Alle mit Pausen')).toBeDisabled()
  await button('Aufnahme stoppen').click()
  await button('Vorbild und Aufnahme').click()
  await expect(group.getByText('Vorbild läuft …')).toBeVisible()
  await expect(group.getByText('Deine Aufnahme läuft …')).toBeVisible({timeout:10000})
  await expect(button('Eigene Aufnahme anhören')).toBeVisible()
  await page.getByText(shadow['alltag-01'].lines[1]).click()
  await expect(button('Aufnehmen')).toBeVisible()
  await page.getByText(shadow['alltag-01'].lines[0]).click()
  await expect(button('Vorbild und Aufnahme')).toBeVisible()
  // Two hash changes in one turn must release the take even if React batches both transitions.
  await page.evaluate(()=>{
    location.hash='home'
    location.hash='shadow/alltag-01'
  })
  await expect(button('Aufnehmen')).toBeVisible()
  await expect(button('Vorbild und Aufnahme')).toHaveCount(0)
  expect(posts).toEqual([])
})
