import { test, expect, type Request } from '@playwright/test'
import { byTrack, steps, deck, lessons } from '../src/content'
import { initial, storageKey, keyFor } from '../src/learning'
import { incidentIds } from '../src/incidentTypes'
import { grammarIndex } from '../src/grammarIndex'
import { dialogs } from '../src/content/dialogs'
import { articles } from '../src/content/reader'
import { courses } from '../src/courseLogic'
import { talkIds } from '../src/talkLog'
import { talkClip } from '../src/talkPractice'
import { radioIds, radioFile } from '../src/radioTypes'
import { articleClip } from '../src/readerTypes'
import { fileName } from '../src/dialogLogic'

test.use({launchOptions:{args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}})

test('two tabs sync bookmarks and settings without losing either', async ({ context, page })=>{
  await page.goto('./#settings')
  const other=await context.newPage()
  await other.goto('./#home')
  await page.getByPlaceholder('Vorname (optional)').fill('Mara')
  await expect(other.locator('h1')).toContainText('Mara')
  await other.getByRole('button',{name:'Wort merken'}).click()
  await page.getByRole('combobox',{name:'Tagesziel'}).selectOption('8')
  await expect(other.getByRole('heading',{name:'0 von 8 Übungen'})).toBeVisible()
  await other.reload()
  await expect(other.getByRole('button',{name:'Aus Merkliste entfernen'})).toBeVisible()
})

test('repeating a finished lesson still leads through the whole sequence',async ({page})=>{
  const l=byTrack('alltag')[0]
  const data=initial()
  for(const skill of steps(l))data.done[keyFor(l,skill)]=true
  await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[storageKey,JSON.stringify(data)])
  await page.goto('./#lesson/'+l.id)
  await page.getByRole('button',{name:l.read.choices[l.read.correct]}).click()
  await page.getByRole('button',{name:'Weiter'}).click()
  await expect(page.getByRole('heading',{name:'Hören'})).toBeVisible()
})

test('local tutor waits for submit, retains turn context and can forget it', async ({page})=>{
  const requests:{messages: {role:string;text:string}[];lesson:string}[]=[]
  await page.route('**/api/tutor',async r=>{
    requests.push(r.request().postDataJSON())
    await r.fulfill({json:{reply:'Wie gefällt dir Berlin?',correction:'Ich bin in Berlin.',explanation:'Hier steht der Dativ.'}})
  })
  await page.goto('./#drill/alltag-01/writing')
  test.skip(!await page.locator('a[href^="#tutor"]').count(),'Public build')
  await page.getByRole('textbox').fill('Ich bin im Berlin.')
  await page.getByRole('link',{name:'Text mit KI besprechen'}).click()
  await page.getByRole('button',{name:'Entwurf einsetzen'}).click()
  expect(requests).toHaveLength(0)
  await page.getByRole('button',{name:'Senden'}).click()
  await expect(page.getByText('Hier steht der Dativ.')).toBeVisible()
  await page.getByRole('button',{name:'Original und Korrektur lokal merken'}).click()
  await page.getByRole('button',{name:'Im Korrekturheft'}).click()
  await page.getByRole('textbox').fill('Ich bin in Berlin.')
  await page.getByRole('button',{name:'Vergleichen'}).click()
  await expect(page.getByRole('heading',{name:'Wie im Vorschlag!'})).toBeVisible()
  await page.getByText('Änderungen am Original').click()
  await expect(page.locator('.change-text del')).toContainText('im')
  await expect(page.locator('.change-text ins')).toContainText('in')
  await page.getByRole('button',{name:'Zum Gespräch'}).click()
  await page.reload()
  await expect(page.getByRole('button',{name:'Korrekturheft (1)'})).toBeVisible()
  await page.getByRole('textbox').fill('Berlin ist wunderschön.')
  page.once('dialog',d=>d.dismiss())
  await page.getByRole('button',{name:'Entwurf einsetzen'}).click()
  await expect(page.getByRole('textbox')).toHaveValue('Berlin ist wunderschön.')
  expect(requests).toHaveLength(1)
  await page.getByRole('textbox').press('Enter')
  await expect(page.getByText('Hier steht der Dativ.')).toHaveCount(2)
  expect(requests[1].lesson).toBe('alltag-01')
  expect(requests[1].messages.map(m=>m.role)).toEqual(['user','assistant','user'])
  page.once('dialog',d=>d.accept())
  await page.getByRole('button',{name:'Gespräch löschen'}).click()
  await page.reload()
  await expect(page.getByText('Hier steht der Dativ.')).toHaveCount(0)
  await page.getByRole('link',{name:'Zurück zur Lektion'}).click()
  await expect(page.getByRole('textbox')).toHaveValue('Ich bin im Berlin.')
  await expect(page.getByText('Erste Fassung gespeichert')).toBeVisible()
})

test('local tutor keeps distinct originals, opens the right correction and respects deletion across tabs',async({page,context})=>{
  test.skip(!!process.env.STATIC_TEST,'Local tutor only')
  const key='sprachwerk.notebook.v1'
  await context.route('**/api/tutor',r=>r.fulfill({json:{reply:'Warum?',correction:'Ich bin in Berlin.',explanation:'Dativ'}}))
  const second=await context.newPage()
  await page.goto('./#tutor')
  await second.goto('./#tutor')
  const save='Original und Korrektur lokal merken'
  const firstText='Ich bin im Berlin.'
  for(const text of [firstText,'Ich bin beim Berlin.']){
    await page.getByRole('textbox').fill(text)
    await page.getByRole('button',{name:'Senden'}).click()
    await page.getByRole('button',{name:save}).click()
  }
  await expect(second.getByRole('button',{name:'Korrekturheft (2)'})).toBeVisible()
  await page.getByRole('button',{name:'Im Korrekturheft'}).first().click()
  await expect(page.getByText(firstText,{exact:true})).toBeVisible()
  page.once('dialog',d=>d.accept())
  await page.getByRole('button',{name:'Eintrag löschen'}).click()
  await expect(second.getByRole('button',{name:'Korrekturheft (1)'})).toBeVisible()
  await second.getByRole('textbox').fill('Ich bin auf Berlin.')
  await second.getByRole('button',{name:'Senden'}).click()
  await second.getByRole('button',{name:save}).click()
  await expect(page.getByText('2 von 2')).toBeVisible()
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).not.toContain(firstText)
  await page.evaluate(k=>localStorage.setItem(k,'invalid'),key)
  await expect(second.getByRole('alert')).toContainText('Korrekturheft')
  await second.getByRole('button',{name:save}).click()
  expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('invalid')
})

test('public app has no tutor and plays downloaded German audio after disconnect',async({page,context})=>{
  test.setTimeout(150000)
  test.skip(!process.env.STATIC_TEST,'Set STATIC_TEST=1 for a local preview of the production build')
  const initialAudio:string[]=[]
  const observe=(request:Request)=>{
    const path=new URL(request.url()).pathname
    if(path.includes('/audio/')||path.endsWith('.mp3'))initialAudio.push(path)
  }
  context.on('request',observe)
  await page.goto('./#settings')
  await expect(page.locator('a[href^="#tutor"]')).toHaveCount(0)
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBeTruthy()
  const progress=page.getByRole('progressbar',{name:'Gespeicherte Audiodateien',exact:true})
  const complete=page.getByText('Alle 774 Audiodateien sind offline verfügbar.',{exact:true})
  const save=page.getByRole('button',{name:'Alle Audios speichern'})
  await expect(progress).toBeVisible()
  await expect(progress).toHaveAttribute('max','774')
  await expect(progress).toHaveAttribute('value','0')
  await expect(save).toBeEnabled()
  context.off('request',observe)
  expect(initialAudio).toEqual([])
  await save.click()
  await expect(complete).toBeVisible({timeout:110000})
  await expect(progress).toHaveAttribute('value','774')
  await expect(progress).toHaveAttribute('max','774')
  await context.setOffline(true)
  await page.reload()
  await expect(complete).toBeVisible()
  await expect(progress).toBeVisible()
  await expect(progress).toHaveAttribute('value','774')
  await expect(progress).toHaveAttribute('max','774')
  await page.goto('./#drill/'+deck.at(-1)!.lesson.id+'/listening')
  await expect.poll(()=>page.locator('audio').evaluate((audio:HTMLAudioElement)=>audio.duration)).toBeGreaterThan(1)
  await page.locator('audio').evaluate((audio:HTMLAudioElement)=>{audio.currentTime=2})
  await expect.poll(()=>page.locator('audio').evaluate((audio:HTMLAudioElement)=>audio.currentTime)).toBeGreaterThan(1)
  const files=lessons.flatMap(l=>['listening','reading','speaking','shadow-0','shadow-1','shadow-2',...l.words.map((_,i)=>'word-'+i)].map(key=>l.id+'-'+key+'.mp3'))
  for(const d of dialogs)files.push(...d.lines.map((_,i)=>fileName(d.lesson,i)))
  for(const g of grammarIndex)files.push('form-'+g.id+'-fix.mp3','form-'+g.id+'-new.mp3')
  files.push(...incidentIds.map(id=>'einsatz-'+id+'.mp3'))
  files.push(...radioIds.map(radioFile))
  files.push(...courses.mix.map(c=>'kurs-'+c.id+'.mp3'))
  for(const id of talkIds){
    files.push(talkClip(id,'model')+'.mp3')
    for(const i of [0,1])files.push(talkClip(id,'ask',i)+'.mp3',talkClip(id,'reply',i)+'.mp3')
  }
  for(const a of articles)files.push(...a.paragraphs.map((_,i)=>articleClip(a.id,i)))
  const failures=await page.evaluate(async list=>{
    const ctx=new OfflineAudioContext(1,22050,22050)
    const errors:string[]=[]
    while(list.length){
      const file=list.pop()!
      try{
        const clip=await fetch('./audio/'+file)
        const buffer=await ctx.decodeAudioData(await clip.arrayBuffer())
        const minimum=file.startsWith('talk-')?(file.includes('-model')?75:file.includes('-reply')?6:1.75):
          file.startsWith('radio-')?40:file.includes('-word-')?0.25:file.includes('-shadow-')?0.8:file.includes('-dialog-')?1.7:file.startsWith('form-')?1:3
        if(buffer.duration<minimum||!buffer.getChannelData(0).some(sample=>Math.abs(sample)>.02))errors.push(file)
      }catch{errors.push(file)}
    }
    return errors
  },files)
  expect(failures).toEqual([])
  await page.goto('./#lesen/nachtzug')
  await page.getByRole('button',{name:'Absatz 3 anhören'}).click()
  await expect.poll(()=>page.locator('audio').evaluate((audio:HTMLAudioElement)=>audio.currentTime)).toBeGreaterThan(0.1)
  await page.goto('./#dialog/azure-01/b')
  await page.getByRole('button',{name:'Beitrag anhören'}).click()
  await expect.poll(()=>page.locator('audio').evaluate((audio:HTMLAudioElement)=>audio.currentTime)).toBeGreaterThan(0.1)
  await page.goto('./#syntax/code-01')
  await expect(page.getByRole('heading',{name:'Satzbau',exact:true})).toBeVisible()
  await expect(page.getByRole('group',{name:'Satzteile'})).toBeVisible()
  await page.goto('./#drill/code-01/writing')
  await page.getByRole('textbox',{name:'Dein Text'}).fill('Beim Aufruf mit null Euro Versandkosten sehe ich einen Fehler.')
  await page.getByRole('button',{name:'Mit Beispiel vergleichen'}).click()
  await expect(page.getByText('Erste Fassung gespeichert')).toBeVisible()
})

test.describe('speaking practice with a simulated microphone',()=>{
  test('record, play back and discard when leaving the exercise',async({page})=>{
    await page.goto('./#drill/code-01/speaking')
    await page.getByRole('button',{name:'Aufnehmen'}).click()
    const stop=page.getByRole('button',{name:/Stopp/})
    await expect(page.getByRole('button',{name:'Ich habe laut geantwortet'})).toBeDisabled()
    await expect(stop).toContainText('2 s')
    await stop.click()
    const audio=page.locator('audio[src^=blob]')
    const played=await audio.evaluate(async (a:HTMLAudioElement)=>{
      const ended=new Promise(resolve=>a.onended=resolve)
      await a.play()
      await ended
      return a.currentTime
    })
    expect(played).toBeGreaterThan(.6)
    const url=await audio.getAttribute('src')
    await page.evaluate(()=>{
      navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}
    })
    await page.getByRole('button',{name:'Neu aufnehmen'}).click()
    await expect(page.getByRole('alert')).toContainText('Kein Mikrofonzugriff')
    await expect(audio).toHaveAttribute('src',url!)
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})))
    await expect(audio).toHaveCount(0)
    await expect(page.getByRole('button',{name:'Aufnehmen'})).toBeVisible()
    await page.getByRole('link',{name:'Heute'}).click()
    await expect(audio).toHaveCount(0)
  })

  test('a cancelled lesson recording closes a late grant and does not create a take',async({page})=>{
    await page.goto('./#drill/code-01/speaking')
    await page.evaluate(()=>{
      navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{
        window.addEventListener('late-permission',()=>resolve({
          getTracks:()=>[{stop(){document.body.dataset.released='yes'}}],
        } as unknown as MediaStream),{once:true})
      })
    })
    await page.getByRole('button',{name:'Aufnehmen'}).click()
    await page.getByRole('button',{name:'Zugriff abbrechen'}).click()
    await page.evaluate(()=>window.dispatchEvent(new Event('late-permission')))
    await expect(page.locator('body')).toHaveAttribute('data-released','yes')
    await expect(page.getByRole('button',{name:'Aufnehmen'})).toBeVisible()
    await expect(page.locator('audio[src^=blob]')).toHaveCount(0)
  })
})
