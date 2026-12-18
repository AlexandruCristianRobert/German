import { expect, test, type Page } from '@playwright/test'
import { byTrack, deck, lessons, trackKeys, tracks } from '../src/content'
import type { Prompt, Quiz } from '../src/types'

test.beforeEach(async ({ page, baseURL }) => {
  const local = new URL(baseURL!).origin
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    return url.origin === local && !url.pathname.includes('/api/') ? route.continue() : route.abort()
  })
})

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true })

async function choose(page: Page, quiz: Quiz, correct = true) {
  // Visible labels include shuffled A/B/C prefixes.
  const text = quiz.choices[(quiz.correct + (correct ? 0 : 1)) % quiz.choices.length]
  await page.getByRole('button', { name: text }).click()
  const feedback = page.getByRole('status')
  await expect(feedback).toContainText(correct ? 'Richtig!' : 'Zum Wiederholen vorgemerkt')
  await expect(feedback).toContainText(quiz.why)
  if (!correct) await expect(feedback).toContainText(quiz.choices[quiz.correct])
}

async function selfCheck(page: Page, task: Prompt) {
  await expect(page.getByText(task.model, { exact: true })).toBeVisible()
  for (const name of task.check) await page.getByRole('checkbox', { name }).check()
  await button(page, 'Selbstcheck abschließen').click()
  await expect(page.getByRole('status')).toContainText('Alle Punkte erfüllt')
  await button(page, 'Weiter').click()
}

test('browse and search each learning track from the catalogue', async ({ page }) => {
  await page.goto('./')
  await link(page, 'Lektionen').click()
  const main = page.getByRole('main')
  const entries = main.locator('a[href^="#lesson/"]')
  await expect(entries).toHaveCount(lessons.length)
  for (const key of trackKeys) {
    const group = byTrack(key)
    const tab = link(page, tracks[key].title)
    await tab.click()
    await expect(tab).toHaveAttribute('aria-current', 'page')
    await expect(entries).toHaveCount(group.length)
    const search = main.getByRole('searchbox')
    await search.fill('zzzz-keine-lektion')
    await expect(main.getByText(/Keine passende Lektion/)).toBeVisible()
    await search.fill(group[0].title.toLocaleUpperCase('de'))
    await main.getByRole('link', { name: group[0].title }).click()
    await expect(heading(page, group[0].title)).toBeVisible()
    await expect(heading(page, 'Lesen')).toBeVisible()
    await link(page, 'Lektionen').click()
  }
})

test('resume an Alltag lesson, finish all skills and clear a mistake from progress', async ({ page }) => {
  const lesson = byTrack('alltag')[0]
  await page.goto('./')
  await link(page, 'Lektion starten').click()
  await expect(heading(page, lesson.title)).toBeVisible()
  await choose(page, lesson.read, false)
  await link(page, 'Heute').click()
  await expect(link(page, 'Fortsetzen')).toBeVisible()
  await page.reload()
  await link(page, 'Fortsetzen').click()

  await expect(heading(page, 'Hören')).toBeVisible()
  const audio = page.locator('audio')
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.duration)).toBeGreaterThan(1)
  await page.getByRole('combobox', { name: 'Sprechtempo' }).selectOption('0.85')
  await expect(audio).toHaveJSProperty('playbackRate', 0.85)
  await page.getByText('Transkript anzeigen').click()
  await expect(page.getByText(lesson.listening)).toBeVisible()
  await choose(page, lesson.listen)
  await button(page, 'Weiter').click()

  await expect(button(page, 'Prüfen')).toBeDisabled()
  await page.getByRole('textbox', { name: 'Lücke' }).fill(' ' + lesson.grammar.answers[0].toLocaleUpperCase('de') + ' ')
  await button(page, 'Prüfen').click()
  await expect(page.getByRole('status')).toContainText('Richtig!')
  await button(page, 'Weiter').click()

  const draft = 'Ich schlage den Park vor, weil dort Konzerte stattfinden. Passt Samstag um zehn?'
  const editor = page.getByRole('textbox', { name: 'Dein Text' })
  await editor.fill(draft)
  await page.reload()
  await expect(editor).toHaveValue(draft)
  await button(page, 'Mit Beispiel vergleichen').click()
  await selfCheck(page, lesson.writing)
  await button(page, 'Ich habe laut geantwortet').click()
  await selfCheck(page, lesson.speaking)

  for (const word of lesson.words) {
    await expect(heading(page, word.en)).toBeVisible()
    await button(page, 'Antwort zeigen').click()
    await expect(heading(page, word.de)).toBeVisible()
    await page.getByRole('button', { name: /^Gewusst/ }).click()
  }
  await button(page, 'Weiter').click()
  await expect(heading(page, 'Lektion abgeschlossen!')).toBeVisible()
  await link(page, 'Fortschritt ansehen').click()
  await expect(page.getByText('1 / ' + lessons.length, { exact: true }).first()).toBeVisible()
  await expect(page.getByText(lesson.words.length + ' / ' + deck.length, { exact: true })).toBeVisible()
  await page.getByText(lesson.title, { exact: true }).and(page.locator('summary')).click()
  await expect(page.getByText(draft)).toBeVisible()

  await page.getByRole('link', { name: lesson.title }).click()
  await expect(heading(page, 'Lesen')).toBeVisible()
  await choose(page, lesson.read)
  await button(page, 'Weiter').click()
  await link(page, 'Fortschritt ansehen').click()
  await expect(page.getByText(/Keine offenen Aufgaben/)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Keine offenen Aufgaben/)).toBeVisible()
})

test('read and solve both technical labs on a phone-sized screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('./')
  await link(page, 'Code & DevOps').click()
  await expect(heading(page, 'Code & DevOps üben')).toBeVisible()
  await expect(link(page, 'Alltag')).toHaveCount(0)
  for (const track of ['code', 'azure'] as const) {
    const lesson = byTrack(track)[0]
    await link(page, tracks[track].title).click()
    await page.getByRole('link', { name: lesson.title }).click()
    await expect(page.locator('pre code')).toHaveText(lesson.lab!.code)
    if (lesson.source) await expect(link(page, 'In Microsoft Learn nachlesen')).toHaveAttribute('href', lesson.source)
    await choose(page, lesson.lab!)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await button(page, 'Weiter').click()
    await expect(heading(page, 'Übung geschafft!')).toBeVisible()
    await link(page, 'Weitere Übungen').click()
  }
  await link(page, 'Heute').click()
  await expect(heading(page, '2 von 5 Übungen')).toBeVisible()
})

test('bookmark a vocabulary card, reverse the prompt and review it when due', async ({ page }) => {
  const word = byTrack('code')[0].words[0]
  await page.clock.install({ time: new Date('2026-03-16T12:00:00Z') })
  await page.goto('./')
  await link(page, 'Wortschatz').click()
  await page.getByRole('combobox', { name: 'Themenbereich' }).selectOption('code')
  await page.getByRole('searchbox').fill(word.en)
  const item = page.getByRole('listitem', { name: word.de, exact: true })
  await item.getByRole('button', { name: 'Wort merken' }).click()
  await page.reload()
  await page.getByRole('button', { name: /^Gemerkt 1$/ }).click()
  await item.getByRole('button', { name: word.de }).click()
  await expect(item).toContainText(word.example)
  await button(page, 'Karte üben').click()
  await expect(heading(page, word.en)).toBeVisible()
  await button(page, 'Englisch → Deutsch').click()
  await expect(heading(page, word.de)).toBeVisible()
  await page.getByRole('textbox').fill('to point out')
  await button(page, 'Antwort zeigen').click()
  await expect(page.getByText(word.en, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /^Nochmal/ }).click()
  await expect(heading(page, '1 Karte geübt')).toBeVisible()
  await link(page, 'Heute').click()
  await expect(page.getByRole('link', { name: /Karteikarten 0 fällig/ })).toBeVisible()
  await page.clock.fastForward(11 * 60 * 1000)
  await page.getByRole('link', { name: /Karteikarten 1 fällig/ }).click()
  await expect(heading(page, word.en)).toBeVisible()
  await button(page, 'Antwort zeigen').click()
  await page.getByRole('button', { name: /^Gewusst/ }).click()
  await link(page, 'Heute').click()
  await expect(page.getByRole('link', { name: /Karteikarten 0 fällig/ })).toBeVisible()
})

test('settings personalize the home screen and survive backup and restore', async ({ page }) => {
  await page.goto('./')
  await link(page, 'Einstellungen').click()
  const name = page.getByRole('textbox', { name: /Wie möchtest du/ })
  await name.fill('Márta')
  await page.getByRole('combobox', { name: 'Tagesziel' }).selectOption('8')
  await page.getByRole('combobox', { name: /Fokus/ }).selectOption('azure')
  const saved = page.waitForEvent('download')
  await button(page, 'Sicherung laden').click()
  const backup = await saved
  await name.fill('Liv')
  const file = page.locator('input[type=file]')
  await file.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('status').filter({hasText:'keine gültige'})).toBeVisible()
  await expect(name).toHaveValue('Liv')
  await file.setInputFiles(await backup.path())
  await page.getByRole('button',{name:'Alles ersetzen'}).click()
  await page.getByRole('button',{name:'Lernstand ersetzen'}).click()
  await expect(page.getByRole('status').filter({hasText:'Sicherung eingelesen'})).toBeVisible()
  await page.reload()
  await expect(name).toHaveValue('Márta')
  await link(page, 'Heute').click()
  await expect(page.getByRole('heading', { name: /, Márta!$/ })).toBeVisible()
  await expect(heading(page, '0 von 8 Übungen')).toBeVisible()
  await expect(heading(page, byTrack('azure')[0].title)).toBeVisible()
})
