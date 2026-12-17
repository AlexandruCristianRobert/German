import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test.use({serviceWorkers: 'block'})
test.beforeEach(async ({page, baseURL}) => {
  const local = new URL(baseURL!).origin
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    return url.origin === local && !url.pathname.includes('/api/') ? route.continue() : route.abort()
  })
})

async function audit(page: Page, view: string) {
  await test.step(view, async () => {
    await expect(page.getByRole('main').getByRole('heading', {level: 1})).toBeVisible({timeout: 30_000})
    await page.evaluate(async () => { await document.fonts.ready })
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    expect.soft(width, view + ' must fit the viewport').toBeLessThanOrEqual(page.viewportSize()!.width)
    const {violations} = await new AxeBuilder({page}).analyze()
    const issues = violations.map(v => ({
      rule: v.id, count: v.nodes.length, example: v.nodes[0].html, reason: v.nodes[0].failureSummary,
    }))
    expect.soft(issues, view + ' accessibility violations').toEqual([])
  })
}

for (const viewport of [{width: 1366, height: 900}, {width: 360, height: 780}]) {
  test('keyboard access and axe at '+viewport.width+'px', async ({page}) => {
    test.setTimeout(240_000)
    await page.setViewportSize(viewport)
    await page.goto('./')
    const nav = page.getByRole('navigation', {name:'Hauptmenü'})
    await audit(page, 'Home')

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link',{name:'Lektion starten'})).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', {name:'Lesen', exact:true})).toBeVisible({timeout: 30_000})
    await audit(page, 'Lesson')

    await nav.getByRole('link', {name:'Lektionen'}).press('Enter')
    await expect(page.getByRole('heading', {name:'Lektionen', exact:true})).toBeVisible({timeout: 30_000})
    await audit(page, 'Lesson catalog')

    await nav.getByRole('link', {name:'Wortschatz'}).press('Enter')
    await expect(page.getByRole('searchbox',{name:'Wortschatz durchsuchen'})).toBeVisible({timeout: 30_000})
    await audit(page, 'Vocabulary')

    await page.getByRole('button',{name:/^\d+ Karten üben$/}).press('Enter')
    await page.getByRole('button',{name:'Antwort zeigen'}).press('Enter')
    await expect(page.getByRole('heading',{level:2})).toBeFocused()
    await audit(page, 'Vocabulary answer')

    const tutor = nav.getByRole('link',{name:'KI-Tutor'})
    if (await tutor.count()) {
      await tutor.press('Enter')
      await expect(page.getByRole('heading',{name:'Gespräch mit KI'})).toBeVisible({timeout: 30_000})
      await audit(page, 'Local tutor')
    }

    await nav.getByRole('link',{name:'Fortschritt'}).press('Enter')
    await expect(page.getByRole('heading',{name:'Fortschritt', exact:true})).toBeVisible({timeout: 30_000})
    await audit(page, 'Progress')

    await page.getByRole('link',{name:'Einstellungen'}).press('Enter')
    await expect(page.getByRole('heading',{name:'Einstellungen'})).toBeVisible({timeout: 30_000})
    await audit(page, 'Settings')
  })
}
