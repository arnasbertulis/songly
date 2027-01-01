import { expect, test, type Page } from '@playwright/test'
import { fakeApple } from './fakeApple'

const APPLE_LOOKUP = 'https://itunes.apple.com/lookup**'

async function openArtists(page: Page) {
  await fakeApple(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'All artists' }).click()
  await page.getByText('Only', { exact: true }).click()
}

async function save(page: Page, key: string, value: unknown) {
  await page.addInitScript(([name, json]) => localStorage.setItem(name, json), [
    `songly.${key}`,
    JSON.stringify(value),
  ] as const)
}

test('the artist panel stays in place when choosing an artist further down', async ({ page }) => {
  await openArtists(page)
  const panel = page.getByRole('dialog')
  const artists = panel.getByRole('checkbox')
  await expect(artists).toHaveCount(60)
  const list = panel.getByRole('list').last()
  await list.evaluate((element) => element.scrollTo(0, 1200))

  const box = await list.boundingBox()
  await page.mouse.click((box?.x ?? 0) + 60, (box?.y ?? 0) + (box?.height ?? 0) / 2)

  await expect(panel.getByRole('checkbox', { checked: true })).toHaveCount(1)
  await expect(panel.getByRole('button', { name: 'Close' })).toBeInViewport()
  expect(await panel.evaluate(({ scrollTop }) => scrollTop)).toBe(0)
})

test('selecting text past the edge of the artist panel keeps it open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await openArtists(page)
  const search = page.getByRole('textbox', { name: 'Find an artist' })
  await search.fill('Arctic Monkeys')
  const box = await search.boundingBox()

  await page.mouse.move((box?.x ?? 0) + 120, (box?.y ?? 0) + 20)
  await page.mouse.down()
  await page.mouse.move(200, 300, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toBeVisible()

  await page.mouse.click(200, 300)
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('the artist panel says when the artists cannot be loaded and tries again', async ({
  page,
}) => {
  const songLists = /\/assets\/(global|lithuanian)-.*\.js/
  await page.route(songLists, (route) => route.abort())
  await openArtists(page)
  await expect(page.getByText('The artists could not be loaded.')).toBeVisible()

  await page.unroute(songLists)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('checkbox', { name: 'The Weeknd' })).toBeVisible()
  await expect(page.getByText('The artists could not be loaded.')).toBeHidden()
})

test('the artist panel says that everyone plays until an artist is chosen', async ({ page }) => {
  await openArtists(page)
  await expect(page.getByText('No artists chosen yet')).toBeVisible()

  await page.getByRole('listitem').getByText('The Weeknd', { exact: true }).click()
  await expect(page.getByText('No artists chosen yet')).toBeHidden()
  await expect(page.getByText('High scores only count')).toBeVisible()
})

test('Escape closes a panel at once', async ({ page }) => {
  await openArtists(page)
  await page.keyboard.press('Escape')

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('button', { name: 'All artists' })).toBeFocused()
})

test('an answer card that waits for more songs cannot be closed for good', async ({ page }) => {
  test.slow()
  await fakeApple(page)
  await page.goto('/')
  await page.getByText('Endless', { exact: true }).click()
  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByText('Song 1', { exact: true })).toBeVisible()
  await page.route(APPLE_LOOKUP, (route) => route.abort())

  const card = page.getByRole('dialog')
  const tryAgain = card.getByRole('button', { name: 'Try again' })
  const next = card.getByRole('button', { name: 'Next song' })

  await expect(async () => {
    await page.getByRole('button', { name: 'Skip song' }).click({ timeout: 1000 })
    await expect(tryAgain.or(next)).toBeVisible({ timeout: 1000 })

    if (await next.isVisible()) {
      await next.click({ timeout: 2000 })
    }

    await expect(tryAgain).toBeVisible({ timeout: 300 })
  }).toPass({ intervals: [0], timeout: 60_000 })

  for (let press = 0; press < 10; press++) {
    await page.keyboard.press('Escape')
  }
  for (let repeat = 0; repeat < 10; repeat++) {
    await page.keyboard.down('Escape')
  }
  await page.keyboard.up('Escape')
  await expect(card).toBeVisible()

  await card.evaluate((dialog: HTMLDialogElement) => dialog.close())
  await expect(card).toBeVisible()
})

test('choices are locked while songs are loading', async ({ page }) => {
  await fakeApple(page)
  let answer = () => {}
  const answered = new Promise<void>((resolve) => (answer = resolve))
  await page.route(APPLE_LOOKUP, async (route) => {
    await answered
    await route.fallback()
  })
  await page.goto('/')
  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByText('Finding songs…')).toBeVisible()

  await expect(page.getByRole('switch', { name: 'Sudden death' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'All artists' })).toBeDisabled()

  answer()
  await expect(page.getByRole('button', { name: 'Skip song' })).toBeVisible()
})

test('explaining sudden death does not move the menu', async ({ page }) => {
  await page.goto('/')
  const rule = page.getByText('Give up on one song and the game is over.')
  const places = () =>
    page
      .locator('main button, main label')
      .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().top))
  const before = await places()

  await expect(rule).toBeHidden()
  await page.getByText('Sudden death', { exact: true }).click()
  await expect(rule).toBeVisible()
  expect(await places()).toEqual(before)
})

test('the focus ring of the volume slider belongs to its box', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Volume' }).click()
  const slider = page.getByRole('slider', { name: 'Volume' })

  await expect(slider).toBeFocused()
  await expect(slider).toHaveCSS('outline-style', 'none')
})

for (const language of ['en', 'lt']) {
  for (const width of [320, 360, 390]) {
    test(`menu choices are easy to tap at ${width}px in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 })
      await save(page, 'settings', {
        theme: 'dark',
        language,
        mode: 'global',
        suddenDeath: true,
        uniqueArtists: true,
        increment: 0.5,
      })
      await save(page, 'gameOptions', {
        length: 'endless',
        endlessDifficulties: ['easy', 'hard'],
        artists: { global: { rule: 'all', names: [] }, lithuanian: { rule: 'all', names: [] } },
      })
      await save(page, 'highScores', { global: 43_194, lithuanian: 43_194 })
      await page.goto('/')
      await expect(page.getByRole('checkbox')).toHaveCount(5)
      await expect(page.locator('html')).toHaveAttribute('lang', language)

      const targets = await page.locator('main label, main fieldset button').evaluateAll((all) =>
        all.map((element) => {
          const { left, right, top, bottom } = element.getBoundingClientRect()

          return { left, right, top, bottom }
        }),
      )

      for (const [index, target] of targets.entries()) {
        expect(target.bottom - target.top).toBeGreaterThanOrEqual(44)
        expect(target.right - target.left).toBeGreaterThanOrEqual(44)
        expect(target.right).toBeLessThanOrEqual(width)

        const overlapping = targets
          .slice(index + 1)
          .filter(
            (other) =>
              other.left < target.right - 0.5 &&
              target.left < other.right - 0.5 &&
              other.top < target.bottom - 0.5 &&
              target.top < other.bottom - 0.5,
          )
        expect(overlapping).toEqual([])
      }

      const overflow = await page
        .getByRole('main')
        .evaluate((main) => main.scrollWidth - main.clientWidth)
      expect(overflow).toBe(0)
    })
  }
}

test('the menu fits a phone with much larger text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await fakeApple(page)
  await page.goto('/')
  await page.addStyleTag({ content: 'html { font-size: 150% }' })
  await expect(page.getByRole('button', { name: 'Lithuanian' })).toBeVisible()

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})
