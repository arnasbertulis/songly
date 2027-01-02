import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { DIFFICULTIES, type Song } from '../src/game/song'
import { fakeApple } from './fakeApple'

const LANDSCAPE_PHONE = { width: 844, height: 390 }

async function saveInBrowser(page: Page, key: string, value: unknown) {
  await page.addInitScript(([name, json]) => localStorage.setItem(`songly.${name}`, json), [
    key,
    JSON.stringify(value),
  ] as const)
}

function saveTheme(page: Page, theme: 'light' | 'dark') {
  return saveInBrowser(page, 'settings', {
    theme,
    language: 'en',
    increment: 0.5,
    uniqueArtists: true,
    mode: 'global',
    suddenDeath: false,
  })
}

async function startLithuanianGame(page: Page): Promise<Song[]> {
  const { gameSongs } = await fakeApple(page)

  await page.goto('/')
  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()

  return gameSongs()
}

async function guess(page: Page, { title, artist }: Song) {
  await page.getByRole('combobox').fill(`${title} ${artist}`)
  await page
    .getByRole('option')
    .filter({ has: page.getByText(title, { exact: true }) })
    .first()
    .click()
}

async function skipSongs(page: Page, count: number, lastButton = 'Next song') {
  for (let song = 1; song <= count; song++) {
    await page.getByRole('button', { name: 'Skip song' }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: song === count ? lastButton : 'Next song' })
      .click()
  }
}

function colourOf(element: Locator, property: 'color' | 'backgroundColor'): Promise<number[]> {
  return element.evaluate((target, name) => {
    const context = document.createElement('canvas').getContext('2d')

    if (!context) {
      throw new Error('The browser cannot draw')
    }

    context.fillStyle = getComputedStyle(target)[name]
    context.fillRect(0, 0, 1, 1)

    return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)]
  }, property)
}

function contrast(first: number[], second: number[]): number {
  const [lighter = 0, darker = 0] = [first, second].map(luminance).toSorted((a, b) => b - a)

  return (lighter + 0.05) / (darker + 0.05)
}

function luminance(colour: number[]): number {
  const [red = 0, green = 0, blue = 0] = colour.map((channel) => {
    const share = channel / 255

    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** Where the page layout puts an element, whatever an animation does to it. */
function distanceFromTop(element: Element): number {
  let distance = 0

  for (let part: Element | null = element; part instanceof HTMLElement; part = part.offsetParent) {
    distance += part.offsetTop
  }

  return distance
}

for (const { theme, background } of [
  { theme: 'dark', background: 'rgb(11, 12, 17)' },
  { theme: 'light', background: 'rgb(252, 252, 254)' },
] as const) {
  test(`the page is ${theme} before the app has loaded`, async ({ page, baseURL }) => {
    const policy = /Content-Security-Policy "(.+)"/.exec(readFileSync('deploy/Caddyfile', 'utf8'))
    let loadApp = () => {}
    const appMayLoad = new Promise<void>((resolve) => (loadApp = resolve))

    await saveTheme(page, theme)
    await page.route(`${baseURL}/`, async (route) => {
      const response = await route.fetch()

      await route.fulfill({
        response,
        headers: { ...response.headers(), 'content-security-policy': policy?.[1] ?? '' },
      })
    })
    await page.route('**/assets/index-*.js', async (route) => {
      await appMayLoad
      await route.continue()
    })
    await page.goto('/', { waitUntil: 'commit' })

    await expect(page.locator('#root')).toBeEmpty()
    await page.waitForFunction(() => document.styleSheets.length > 0)
    const shown = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
    expect(shown).toBe(background)
    loadApp()
    await expect(page.getByRole('button', { name: 'Global' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
  })
}

test('the results open at the top with the score focused, also on a phone held sideways', async ({
  page,
}) => {
  await page.setViewportSize(LANDSCAPE_PHONE)
  await startLithuanianGame(page)
  await skipSongs(page, 5, 'See your score')
  const score = page.getByRole('heading', { name: 'Final score 0 points' })

  await expect(score).toBeFocused()
  await expect(score).toBeInViewport({ ratio: 1 })
  await expect(score).toHaveCSS('outline-style', 'none')
  await expect(page.getByRole('button', { name: 'New game' })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('the bars fill one after another while the score counts up', async ({ page }) => {
  await saveInBrowser(page, 'highScores', { global: 0, lithuanian: 1_000 })
  const [answer] = await startLithuanianGame(page)
  await guess(page, answer as Song)
  await page.getByRole('button', { name: 'Next song' }).click()
  await skipSongs(page, 3)
  await page.getByRole('button', { name: 'Skip song' }).click()
  await page.evaluate(() => {
    const shown: string[] = []
    Object.assign(window, { shown })
    new MutationObserver(() => {
      const score = document.querySelector('h1 [aria-hidden]')?.textContent

      if (score) {
        shown.push(score)
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true })
  })
  await page.getByRole('button', { name: 'See your score' }).click()

  const delays = await page
    .locator('main li .waiting-bar')
    .evaluateAll((bars) => bars.map((bar) => getComputedStyle(bar).animationDelay))
  expect(delays).toEqual(['0s', '0.08s', '0.16s', '0.24s', '0.32s'])

  const comment = page.getByText('New high score, 9,000 more than before')
  const placeOnPage = () => comment.evaluate(distanceFromTop)
  const place = await placeOnPage()
  await expect(page.getByText('10,000', { exact: true })).toHaveCount(2)
  const shown = await page.evaluate(() => (window as unknown as { shown: string[] }).shown)
  expect(shown[0]).toBe('0')
  expect(new Set(shown).size).toBeGreaterThan(3)
  await expect(comment).toHaveCSS('opacity', '1')
  expect(await placeOnPage()).toBe(place)
})

test('with reduced motion the final score is there at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const [answer] = await startLithuanianGame(page)
  await guess(page, answer as Song)
  await page.getByRole('button', { name: 'Next song' }).click()
  await skipSongs(page, 4, 'See your score')

  expect(await page.locator('h1 [aria-hidden]').textContent()).toBe('10,000')
  expect(
    await page.locator('main').evaluate((main) => main.getAnimations({ subtree: true }).length),
  ).toBe(0)
})

test('a finished song shows its title in place of the song number', async ({ page }) => {
  await fakeApple(page)
  await page.goto('/')
  await page.getByText('Endless', { exact: true }).click()
  await page.getByText('Lithuanian', { exact: true }).click()
  await skipSongs(page, 1)
  const songNumber = page.getByText('Song 2', { exact: true })
  const finishedSong = page.getByRole('main').getByRole('listitem').first()

  await expect(songNumber).toBeVisible()
  await finishedSong.click()
  await expect(finishedSong.locator('span[aria-hidden]').last()).toBeVisible()
  await expect(songNumber).toBeHidden()
})

test('the unlocked bars stand out from a light page', async ({ page }) => {
  await saveTheme(page, 'light')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await startLithuanianGame(page)
  const bar = page
    .getByRole('slider', { name: 'Song position' })
    .locator('i[data-unlocked]')
    .first()
  const canvas = await colourOf(page.locator('body'), 'backgroundColor')

  for (const difficulty of DIFFICULTIES) {
    await page.getByRole('button', { name: difficulty, exact: true }).click()
    expect(contrast(await colourOf(bar, 'backgroundColor'), canvas)).toBeGreaterThanOrEqual(3)
  }
})

for (const theme of ['light', 'dark'] as const) {
  test(`chosen and other difficulties can be read on a ${theme} page`, async ({ page }) => {
    await saveTheme(page, theme)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByText('Endless', { exact: true }).click()
    const canvas = await colourOf(page.locator('body'), 'backgroundColor')
    const word = (difficulty: string) => page.locator('label').filter({ hasText: difficulty })

    for (const difficulty of DIFFICULTIES) {
      expect(contrast(await colourOf(word(difficulty), 'color'), canvas)).toBeGreaterThanOrEqual(
        4.5,
      )
    }

    await word('hard').click()
    await page.mouse.move(0, 0)
    expect(contrast(await colourOf(word('hard'), 'color'), canvas)).toBeGreaterThanOrEqual(4.5)
  })
}

test('choices, bars and the selected song stay visible with forced colours', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  await fakeApple(page)
  await page.goto('/')
  await page.getByText('Endless', { exact: true }).click()
  const background = (element: Locator) => colourOf(element, 'backgroundColor')
  const canvas = await background(page.locator('body'))

  expect(await background(page.locator('label').filter({ hasText: 'Endless' }))).not.toEqual(
    await background(page.locator('label').filter({ hasText: '5 songs' })),
  )

  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
  const slider = page.getByRole('slider', { name: 'Song position' })
  expect(await background(slider.locator('i[data-unlocked]').first())).not.toEqual(canvas)
  expect(await background(slider.locator('i:not([data-unlocked])').last())).not.toEqual(canvas)
  await expect(page.getByRole('button', { name: 'Skip song' })).toHaveCSS('border-top-width', '1px')

  await page.getByRole('combobox').fill('a')
  const options = page.getByRole('option')
  expect(await background(options.first())).not.toEqual(await background(options.nth(1)))
})

test('the header fits a phone with much larger text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await startLithuanianGame(page)
  await page.addStyleTag({ content: 'html { font-size: 24px }' })
  await page.getByText('0 points', { exact: true }).evaluate((points) => {
    points.textContent = '40,000 points'
  })
  const controls = page.locator('header button')

  await expect(controls).toHaveCount(4)
  for (const control of await controls.all()) {
    await expect(control).toBeInViewport({ ratio: 1 })
  }
})

test('repeated taps on See your score keep the result open on a phone held sideways', async ({
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 360 })
  const [answer] = await startLithuanianGame(page)
  await guess(page, answer as Song)
  await page.getByRole('button', { name: 'Next song' }).click()
  await skipSongs(page, 3)
  await page.getByRole('button', { name: 'Skip song' }).click()
  const last = page.getByRole('button', { name: 'See your score' })
  const score = page.getByRole('heading', { name: 'Final score' })
  const { x, y, width, height } = (await last.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }

  await last.click()
  await expect(score).toBeVisible()
  for (const share of [0.3, 0.5, 0.7]) {
    await page.mouse.click(x + width * share, y + height / 2)
  }
  await page.waitForTimeout(700)
  await expect(score).toBeVisible()

  await page.getByRole('button', { name: 'New game' }).click()
  await expect(page.getByRole('combobox')).toBeVisible()
})
