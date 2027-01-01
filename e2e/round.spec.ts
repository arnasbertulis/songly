import { expect, test, type Locator, type Page } from '@playwright/test'
import type { Song } from '../src/game/song'
import { fakeApple, songs } from './fakeApple'

const PRESS_MS = 80

async function startLithuanianGame(page: Page): Promise<Song[]> {
  const { gameSongs } = await fakeApple(page)

  await page.goto('/')
  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()

  return gameSongs()
}

function wrongSongFor(answers: Song[]): Song {
  return songs.find(({ artistId }) => artistId !== answers[0]?.artistId) as Song
}

const waveform = (page: Page) => page.getByRole('slider', { name: 'Song position' })

async function placeIn(element: Locator, across: number, down = 0.5) {
  const box = await element.boundingBox()

  if (!box) {
    throw new Error('The element is not on the page')
  }

  return { x: box.x + box.width * across, y: box.y + box.height * down }
}

async function doubleClick(page: Page, element: Locator, across: number) {
  const { x, y } = await placeIn(element, across)
  await page.mouse.dblclick(x, y, { delay: PRESS_MS })
}

test('the Tab key goes from the search box to the unlock button', async ({ page }) => {
  await startLithuanianGame(page)
  const search = page.getByRole('combobox')
  const unlock = page.getByRole('button', { name: '+0.5s, costs 2,199 points' })

  await search.fill('foje')
  await search.press('Tab')
  await expect(unlock).toBeFocused()

  await search.fill('foje')
  await search.press('Escape')
  await search.press('Tab')
  await expect(unlock).toBeFocused()
})

for (const { width, height } of [
  { width: 1280, height: 720 },
  { width: 375, height: 667 },
]) {
  test(`double-clicking Next song leaves the new song alone at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await startLithuanianGame(page)

    for (const across of [0.1, 0.5, 0.9]) {
      await page.getByRole('button', { name: 'Skip song' }).click()
      const next = page.getByRole('button', { name: 'Next song' })
      await next.click({ trial: true })
      await doubleClick(page, next, across)

      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(page.getByText('10,000 points if you guess now')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
    }
  })
}

test('double-clicking a mode does not move the marker', async ({ page }) => {
  await fakeApple(page)
  const preview = page.waitForResponse('https://preview.test/**')
  await page.goto('/')
  await (await preview).finished()
  await page.waitForTimeout(500)
  await doubleClick(page, page.getByRole('button', { name: 'Global' }), 0.5)

  await expect(page.getByText('10,000 points if you guess now')).toBeVisible()
  await expect(waveform(page)).toHaveAttribute('aria-valuenow', '0.1')
})

test('double-clicking a wrong song does nothing else', async ({ page }) => {
  const [answer] = await startLithuanianGame(page)
  await page
    .getByRole('combobox')
    .fill(answer?.artist.includes('Foje') ? 'andrius mamontovas' : 'foje')
  const option = page.getByRole('option').nth(3)
  await option.hover()
  await doubleClick(page, option, 0.5)

  await expect(page.getByText('That costs 500 points')).toBeVisible()
  await expect(page.getByText('9,500 points if you guess now')).toBeVisible()
  await expect(waveform(page)).toHaveAttribute('aria-valuenow', '0.1')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('a click that closes the songs does not press what was below them', async ({ page }) => {
  await startLithuanianGame(page)
  const skip = await placeIn(page.getByRole('button', { name: 'Skip song' }), 0.5)

  await page.getByRole('combobox').fill('a')
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.mouse.click(skip.x, skip.y + 300)
  await page.mouse.click(skip.x, skip.y)

  await expect(page.getByRole('button', { name: 'Skip song' })).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('a wrong guess closes the keyboard of a phone only', async ({ page, isMobile }) => {
  const { title, artist } = wrongSongFor(await startLithuanianGame(page))
  const search = page.getByRole('combobox')

  await search.click()
  await search.fill(`${title} ${artist}`)
  await page.getByRole('option').first().click()
  await expect(page.getByText('That costs 500 points')).toBeVisible()

  if (isMobile) {
    await expect(search).not.toBeFocused()
  } else {
    await expect(search).toBeFocused()
  }
})

for (const { width, height } of [
  { width: 844, height: 390 },
  { width: 640, height: 360 },
  { width: 932, height: 430 },
]) {
  test(`the whole round fits on a phone held sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const [answer] = await startLithuanianGame(page)
    const search = page.getByRole('combobox')
    const expectRoundToFit = async () => {
      for (const part of [
        page.getByRole('main').getByText('10,000', { exact: true }),
        waveform(page),
        search,
        page.getByRole('button', { name: '+0.5s' }),
        page.getByRole('button', { name: 'Play', exact: true }),
        page.getByRole('button', { name: 'Skip song' }),
      ]) {
        await expect(part).toBeInViewport({ ratio: 1 })
      }
    }

    await expectRoundToFit()
    await search.fill('a')
    await expect(search).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('option').nth(1)).toBeInViewport({ ratio: 1 })

    await search.fill(`${answer?.title} ${answer?.artist}`)
    await page.getByRole('option').first().click()
    const card = page.getByRole('dialog')
    await expect(card.locator('img').first()).toBeInViewport({ ratio: 1 })
    await expect(card.getByRole('heading')).toBeInViewport({ ratio: 1 })
    await card.getByRole('button', { name: 'Next song' }).click()
    await expectRoundToFit()
  })
}

test('search results are visible on a zoomed-in computer', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 450 })
  await startLithuanianGame(page)
  await page.getByRole('combobox').pressSequentially('a')

  await expect(page.getByRole('combobox')).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('option').nth(2)).toBeInViewport({ ratio: 1 })
})

test('the buttons fit on the smallest phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await startLithuanianGame(page)
  const edges = () =>
    page.locator('main button:not(ol button)').evaluateAll((buttons) => {
      const boxes = buttons.map((button) => button.getBoundingClientRect())

      return [
        Math.min(...boxes.map(({ left }) => left)),
        Math.max(...boxes.map(({ right }) => right)),
      ]
    })
  const expectButtonsToFit = async () => {
    const [left, right] = await edges()
    expect(left).toBeGreaterThanOrEqual(19)
    expect(right).toBeLessThanOrEqual(301)
  }

  await expectButtonsToFit()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByText('Lietuvių', { exact: true }).click()
  await page.getByRole('button', { name: 'Uždaryti' }).click()
  await expectButtonsToFit()
})

test('the buttons wrap when the text of a phone is enlarged', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only Chromium can change the font size')
  await page.setViewportSize({ width: 390, height: 844 })
  const session = await page.context().newCDPSession(page)
  await session.send('Page.setFontSizes', { fontSizes: { standard: 24 } })
  await startLithuanianGame(page)

  const play = await page.getByRole('button', { name: 'Play', exact: true }).boundingBox()
  const skip = await page.getByRole('button', { name: 'Skip song' }).boundingBox()
  expect((skip?.x ?? 0) + (skip?.width ?? 0)).toBeLessThanOrEqual(390)
  expect(skip?.y).toBeGreaterThanOrEqual((play?.y ?? 0) + (play?.height ?? 0))
})

test('swiping up over the waveform scrolls, swiping sideways moves the marker', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Only the phone has a touch screen')
  await page.setViewportSize({ width: 390, height: 450 })
  await startLithuanianGame(page)
  const slider = waveform(page)
  const session = await page.context().newCDPSession(page)
  const swipe = async (across: number, down: number) => {
    const { x, y } = await placeIn(slider, 0.5)
    const touch = (type: 'touchStart' | 'touchMove', share: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [{ x: x + across * share, y: y + down * share }],
      })

    await touch('touchStart', 0)
    for (let step = 1; step <= 10; step++) {
      await touch('touchMove', step / 10)
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  await page.waitForTimeout(500)
  await swipe(0, -100)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(30)
  await expect(slider).toHaveAttribute('aria-valuenow', '0.1')

  await swipe(90, 5)
  await expect
    .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
    .toBeGreaterThan(12)

  const { x, y } = await placeIn(slider, 0.25)
  await page.touchscreen.tap(x, y)
  await expect(slider).toHaveAttribute('aria-valuenow', /^1\.[89]/)
})

test('a search without results is announced', async ({ page }) => {
  await startLithuanianGame(page)
  await page.getByRole('combobox').fill('zzzzqq')

  await expect(page.getByRole('status').filter({ hasText: 'No songs match that' })).toBeInViewport()
  await expect(page.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false')
})
