import { expect, test, type Page } from '@playwright/test'
import { dialogs } from '../src/content/dialogs'
import { broadcasts } from '../src/content/radio'
import { articles } from '../src/content/reader'
import { talks } from '../src/content/talks'
import { initial, localDay, storageKey, type State } from '../src/learning'

const now = new Date(2030, 4, 17, 12)
const day = localDay(now)
const [episode] = broadcasts
const plain = '#radio/' + episode.id
const review = plain + '/review'
const section = (page: Page) => page.getByRole('region', {name: 'Gezielt wiederholen'})
const button = (page: Page, name: string) => page.getByRole('button', {name, exact: true})
const saved = (page: Page): Promise<State> => page.evaluate(key => JSON.parse(localStorage.getItem(key)!), storageKey)

function assessed(assisted = true): State {
  const choices = episode.questions.map((q, i) => !assisted && !i ? (q.correct + 1) % 3 : q.correct)
  return {
    ...initial(), days: {[day]: 1},
    radio: {[episode.id]: {
      choices, checked: true, withText: assisted, notes: 'Am Tisch', reply: 'Ich würde zuerst fragen.',
      day, ...(assisted ? {best: 3} : {best: 2, unaided: 2}),
    }},
  }
}

async function open(page: Page, state: State, route = '#home') {
  await page.setViewportSize({width: 320, height: 740})
  await page.clock.setFixedTime(now)
  await page.addInitScript(([key, data]) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, data)
  }, [storageKey, JSON.stringify(state)])
  await page.goto('./' + route)
}

test('Home keeps three recommendations while Progress exposes every activity and the exact dialogue roles', async ({page}) => {
  const [dialog] = dialogs
  const state: State = {
    ...assessed(),
    reader: {[articles[0].id]: {responses: [], draft: '', pinned: [], best: 1, readDay: day}},
    talks: {[talks[0].id]: {notes: ['', '', '', ''], last: {
      day, seconds: 100, reply: 22, question: 1, marks: [true, true, true, false],
    }}},
    dialogs: {[dialog.lesson + '/0']: {day, confident: 1}, [dialog.lesson + '/1']: {day, confident: 0}},
  }
  await open(page, state)
  const panel = section(page)
  await expect(panel.getByRole('link')).toHaveCount(3)
  await expect(panel.locator('summary')).toHaveCount(0)
  await expect(panel).toContainText('Als ' + dialog.roles[1] + ' antworten')
  await expect(panel.locator('a').first()).toHaveAttribute('href', '#dialog/' + dialog.lesson + '/b')
  await page.goto('./#progress')
  await expect(page.getByRole('heading', {name: 'Fortschritt', exact: true})).toBeVisible()
  await expect(page.getByText('Keine offenen Aufgaben zum Wiederholen.')).toHaveCount(0)
  await expect(panel.getByRole('link')).toHaveCount(3)
  await panel.getByText('2 weitere Übungen', {exact: true}).press('Enter')
  await expect(panel.getByRole('link')).toHaveCount(5)
  await expect(panel.locator('a[href="' + review + '"]')).toContainText('Bisher nur mit Transkript')
  await expect(panel).toContainText('Die Rückfrage begründet beantworten')
  await expect(page.getByRole('link',{name:new RegExp(episode.title)})).toHaveCount(1)
  await expect(page.getByRole('link',{name:new RegExp(talks[0].title)})).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await panel.getByText('2 weitere Übungen', {exact: true}).press('Enter')
  await expect(panel.getByRole('link')).toHaveCount(3)
  expect(await saved(page)).toEqual(state)
})

test('A checked recommendation hides solutions, allows explicit inspection and preserves notes and credit on retry', async ({page}) => {
  const state = assessed()
  await open(page, state)
  const link = section(page).getByRole('link')
  const question = episode.questions[0]
  await expect(link).toHaveAttribute('href', review)
  await link.press('Enter')
  await expect(button(page, 'Erneut üben')).toBeVisible()
  await expect(page.getByText(question.why, {exact: true})).toHaveCount(0)
  await expect(page.getByText(question.options[question.correct], {exact: true})).toHaveCount(0)
  expect(await saved(page)).toEqual(state)
  await button(page, 'Letzte Auswertung ansehen').press('Enter')
  await expect(page.getByText(question.why)).toBeVisible()
  await expect(page.getByRole('heading', {name: '3 von 3 richtig'})).toBeFocused()
  expect(await saved(page)).toEqual(state)
  await page.goto('./#home')
  await link.click()
  await button(page, 'Erneut üben').press('Enter')
  await expect(page.getByRole('heading', {name: 'Hörverstehen'})).toBeFocused()
  await expect(page.getByText('0 von 3 beantwortet')).toBeVisible()
  await expect(page.getByText(question.why)).toHaveCount(0)
  const before = state.radio![episode.id]
  expect((await saved(page)).radio![episode.id]).toEqual({...before, checked: false, withText: false, choices: [-1, -1, -1]})
  for (const [i, q] of episode.questions.entries()) {
    await page.getByRole('radio', {name: q.options[q.correct], exact: true}).check()
    if (i < 2) await button(page, 'Weiter').click()
  }
  await button(page, 'Antworten prüfen').click()
  await expect(page.getByRole('heading', {name: '3 von 3 richtig'})).toBeVisible()
  const done = await saved(page)
  expect(done.days).toEqual(state.days)
  expect(done.radio![episode.id]).toEqual({...before, withText: false, unaided: 3})
  await page.goto('./#progress')
  await expect(page.getByText('Keine offenen Aufgaben zum Wiederholen.')).toBeVisible()
  await expect(section(page)).toHaveCount(0)
})

test('Ordinary radio links still show results and an unfinished retry resumes even at the review URL', async ({page}) => {
  const state = assessed(false)
  await open(page, state, plain)
  await expect(page.getByText(episode.questions[0].why)).toBeVisible()
  await page.goto('./#progress')
  await section(page).getByRole('link').click()
  await expect(button(page, 'Letzte Auswertung ansehen')).toBeVisible()
  await expect(page.getByText(episode.questions[0].why)).toHaveCount(0)
  await button(page, 'Erneut üben').click()
  await page.getByRole('radio').first().check()
  const partial = await saved(page)
  await page.goto('./#home')
  await expect(section(page).getByRole('link')).toHaveAttribute('href', plain)
  await page.goto('./' + review)
  await expect(page.getByText('1 von 3 beantwortet')).toBeVisible()
  await expect(page.getByText(episode.questions[1].prompt)).toBeVisible()
  await expect(button(page, 'Erneut üben')).toHaveCount(0)
  expect(await saved(page)).toEqual(partial)
})
