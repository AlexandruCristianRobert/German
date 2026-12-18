import {test, expect, type Page} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { dialogs } from '../src/content/dialogs'
import { storageKey, type State } from '../src/learning'

test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}})
const stored=(page:Page):Promise<State>=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),storageKey)
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true})
const first=dialogs.find(d=>d.lesson==='code-01')!
const sample='Das ist nur eine Probeantwort für meinen Dialog.'
async function access(page:Page){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>[v.id,v.nodes[0].html])).toEqual([])
}
async function practice(page:Page,role:0|1,check=false){
  for(let i=0;i<6;i++){
    const line=first.lines[i]
    if(i%2!==role){
      const next=button(page,i===5?'Zur Auswertung':'Antwort formulieren')
      await expect(next).toBeDisabled()
      await button(page,'Text anzeigen').click()
      await expect(page.getByText(line.text,{exact:true})).toBeVisible()
      await next.click()
    }else{
      await expect(page.getByText(line.goal,{exact:true})).toBeVisible()
      const compare=button(page,'Mit Beispiel vergleichen')
      await expect(compare).toBeDisabled()
      await expect(page.getByText(line.text)).toHaveCount(0)
      if(i<2){
        await page.getByRole('textbox').fill(sample)
        await compare.click()
        if(check)await access(page)
        await button(page,'Überarbeiten').click()
        await expect(page.getByRole('textbox')).toHaveValue(sample)
      }else await page.getByRole('checkbox').check()
      await compare.click()
      await expect(page.getByText(line.tip,{exact:true})).toBeVisible()
      await button(page,i<2?'Noch unsicher':'Ziel erreicht').click()
    }
  }
  await expect(page.getByRole('heading',{name:'Gespräch abgeschlossen'})).toBeVisible()
  await expect(page.getByText('2 von 3 Antworten sicher')).toBeVisible()
}

test('choose a dialogue, practice each side on a phone and retain only scores',async({page})=>{
  const posts:string[]=[]
  page.on('request',req=>{if(req.method()==='POST')posts.push(req.url())})
  await page.setViewportSize({width:360,height:800})
  await page.goto('./#home')
  await page.getByRole('link',{name:/Dialogtraining/}).click()
  await page.getByRole('combobox',{name:'Situation'}).focus()
  await page.getByRole('combobox',{name:'Situation'}).selectOption('code-01')
  await expect(page.getByRole('combobox',{name:'Situation'})).toBeFocused()
  await expect(page.getByRole('heading',{name:first.title})).toBeVisible()
  await access(page)
  await page.getByRole('link',{name:/Tester .*Rolle übernehmen/}).click()
  await practice(page,0,true)
  await access(page)
  if(process.env.STATIC_TEST)await expect(page.getByText(/KI-Tutor/)).toHaveCount(0)
  await page.getByRole('link',{name:'Rollen wechseln'}).click()
  await practice(page,1)
  await page.getByRole('link',{name:'Dialogtraining'}).click()
  await expect(page.getByText('2 von 30 Rollen geübt')).toBeVisible()
  await page.reload()
  const s=await stored(page)
  expect(Object.values(s.days)).toEqual([2])
  expect(s.dialogs?.['code-01/1'].confident).toBe(2)
  expect(JSON.stringify(s)).not.toContain(sample)
  expect(posts).toEqual([])
})

test('dialogue playback changes voices, stops on navigation and unlocks the next turn',async({page})=>{
  await page.goto('./#drill/code-01/speaking')
  await page.getByRole('link',{name:'Dialogtraining zur Lektion'}).click()
  await page.getByRole('combobox',{name:'Tempo'}).selectOption('1.15')
  const audio=page.locator('audio')
  await page.getByText('Gespräch mitlesen').click()
  await button(page,'Ganzen Dialog anhören').click()
  await expect.poll(()=>audio.evaluate((a:HTMLAudioElement)=>a.currentTime)).toBeGreaterThan(.1)
  await expect(audio).toHaveJSProperty('playbackRate',1.15)
  await audio.evaluate((a:HTMLAudioElement)=>{a.currentTime=a.duration-.07})
  await expect(audio).toHaveAttribute('src',/code-01-dialog-1.mp3/)
  await expect(page.locator('.dialog-script [aria-current]')).toContainText(first.roles[1])
  const player=await audio.elementHandle()
  await page.getByRole('link',{name:/Entwicklerin .*Rolle übernehmen/}).click()
  await expect(page.getByRole('combobox',{name:'Tempo'})).toHaveValue('1.15')
  await button(page,'Beitrag anhören').click()
  expect(await player!.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true)
  await expect(button(page,'Antwort formulieren')).toBeEnabled({timeout:15000})
  await button(page,'Antwort formulieren').click()
  await button(page,'Aufnehmen').click()
  await expect(page.getByText('1 / 30 s')).toBeVisible()
  await button(page,'Aufnahme stoppen').click()
  await expect(button(page,'Eigene Aufnahme anhören')).toBeVisible()
  await expect(button(page,'Vorbild und Aufnahme')).toHaveCount(0)
  await expect(button(page,'Mit Beispiel vergleichen')).toBeEnabled()
  await button(page,'Mit Beispiel vergleichen').click()
  await expect(button(page,'Vorbild und Aufnahme')).toBeVisible()
  await button(page,'Ziel erreicht').click()
  expect((await stored(page)).dialogs).toBeUndefined()
})

test('local tutor handoff creates an editable draft with no submission until explicit send',async({page})=>{
  test.skip(!!process.env.STATIC_TEST,'Local tutor only')
  const requests:{mode:string;lesson:string;messages:{text:string}[]}[]=[]
  await page.route('**/api/tutor',async r=>{
    requests.push(r.request().postDataJSON())
    await r.fulfill({json:{reply:'Wie würdest du den Warenkorb testen?',correction:'',explanation:''}})
  })
  await page.goto('./#dialog/code-01/b')
  await practice(page,1)
  await button(page,'Als Entwurf im KI-Tutor öffnen').click()
  await expect(page.getByRole('textbox')).toHaveValue(new RegExp(sample))
  await expect(page.getByRole('textbox')).toHaveValue(/Meine Rolle: Entwicklerin/)
  expect(requests).toEqual([])
  await button(page,'Senden').click()
  await expect(page.getByText('Wie würdest du den Warenkorb testen?')).toBeVisible()
  expect(requests).toHaveLength(1)
  expect(requests[0]).toMatchObject({mode:'role',lesson:'code-01'})
  expect(requests[0].messages[0].text).toContain(first.scene)
  await page.getByRole('link',{name:'Zurück zum Dialogtraining'}).click()
  await expect(page.getByRole('heading',{name:first.title})).toBeVisible()
  await page.getByRole('link',{name:/Tester .*Rolle übernehmen/}).click()
  await practice(page,0)
  await button(page,'Als Entwurf im KI-Tutor öffnen').click()
  await expect(page.getByRole('textbox')).toHaveValue(/Meine Rolle: Tester/)
  await button(page,'Senden').click()
  await expect(page.getByText('Wie würdest du den Warenkorb testen?')).toBeVisible()
  expect(requests[1].messages).toHaveLength(1)
})

test('a fresh dialogue handoff keeps the previous unsent message available after a second trip away',async({page})=>{
  test.skip(!!process.env.STATIC_TEST,'Local tutor only')
  const requests:string[]=[]
  await page.route('**/api/**',r=>{requests.push(r.request().url());return r.abort()})
  const draft='Ich prüfe noch den Gutscheincode.'
  await page.goto('./#tutor/role/code-01/dialog-0')
  await page.getByRole('textbox').fill(draft)
  await page.goto('./#dialog/code-01/a')
  await practice(page,0)
  await button(page,'Als Entwurf im KI-Tutor öffnen').click()
  await expect(page.getByRole('textbox')).toHaveValue(new RegExp(sample))
  await page.getByRole('link',{name:'Heute',exact:true}).click()
  await expect(page.locator('.hero')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('textbox')).toHaveValue(new RegExp(sample))
  await page.getByText('Voriger Entwurf zu diesem Gespräch').click()
  page.once('dialog',d=>d.accept())
  await button(page,'Vorigen Entwurf einsetzen').click()
  await expect(page.getByRole('textbox')).toHaveValue(draft)
  expect(requests).toEqual([])
  expect(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]))).not.toContain(draft)
})
