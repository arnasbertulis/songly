import { expect, test, type Page } from '@playwright/test'
import type { Song } from '../src/game/song'
import { fakeApple } from './fakeApple'

const LOOKUP = 'https://itunes.apple.com/lookup**'

async function openMenu(page: Page) {
  await fakeApple(page)
  await page.goto('/')
}

async function startGame(page: Page) {
  // The menu ignores a click that comes right after a game, so try again like a player would.
  await expect(async () => {
    await page.getByRole('button', { name: 'Lithuanian' }).click()
    await expect(page.getByRole('combobox')).toBeVisible({ timeout: 1_000 })
  }).toPass()
}

async function guess(page: Page, song: Song | undefined) {
  await page.getByRole('combobox').fill(`${song?.title} ${song?.artist}`)
  await page
    .getByRole('option')
    .filter({ has: page.getByText(song?.title ?? '', { exact: true }) })
    .first()
    .click()
}

async function skipSongs(page: Page, count: number) {
  for (let song = 1; song <= count; song++) {
    await page.getByRole('button', { name: 'Skip song' }).click()
    await page.getByRole('button', { name: /Next song|See your score/ }).click()
  }
}

function saved<Value>(page: Page, key: string): Promise<Value> {
  return page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? 'null') as Value, key)
}

test('a running game survives a reload', async ({ page }) => {
  const { gameSongs } = await fakeApple(page)
  await page.goto('/')
  await startGame(page)
  await guess(page, gameSongs()[0])
  const card = page.getByRole('dialog', { name: gameSongs()[0]?.title })
  await expect(card).toBeVisible()

  await page.reload()
  await expect(card.getByText('10,000', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next song' }).click()
  await page.getByRole('button', { name: '+0.5s' }).click()
  await expect(page.getByText('7,801 points if you guess now')).toBeVisible()

  await page.reload()
  await expect(page.getByText('7,801 points if you guess now')).toBeVisible()
  await expect(page.getByText('10,000 points', { exact: true })).toBeVisible()
  await guess(page, gameSongs()[1])
  await expect(page.getByRole('dialog', { name: gameSongs()[1]?.title })).toBeVisible()
})

test('an endless game keeps going after a reload, and its result can be reloaded', async ({
  page,
}) => {
  await openMenu(page)
  await page.getByText('Endless', { exact: true }).click()
  await startGame(page)
  await skipSongs(page, 2)
  await page.route(LOOKUP, () => undefined)
  await skipSongs(page, 1)
  await page.unroute(LOOKUP)
  await page.reload()

  await skipSongs(page, 3)
  await expect(page.getByText('Song 7', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'End game' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'End game' }).click()
  await expect(page.getByText('0 of 6 songs guessed')).toBeVisible()

  await page.reload()
  await expect(page.getByText('0 of 6 songs guessed')).toBeVisible()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Lithuanian' })).toBeVisible()
})

test('a broken saved game leads to the menu', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('songly.session', '{"game":{}}'))
  await openMenu(page)
  await startGame(page)
})

test('Back asks before leaving a running game', async ({ page }) => {
  await openMenu(page)
  await startGame(page)
  const question = page.getByRole('dialog', { name: 'Quit this game?' })

  for (const answer of ['Keep playing', 'Escape']) {
    await page.goBack()
    await expect(question).toBeVisible()
    await (answer === 'Escape'
      ? page.keyboard.press('Escape')
      : page.getByRole('button', { name: answer }).click())
    await expect(question).toBeHidden()
    await expect.poll(() => page.evaluate(() => history.state as unknown)).not.toBeNull()
  }

  await page.goBack()
  await page.goForward()
  await expect(question).toBeHidden()

  await page.goBack()
  await question.getByRole('button', { name: 'Quit' }).click()
  await expect(page.getByRole('button', { name: 'Lithuanian' })).toBeVisible()
})

test('Back leads from the result to the menu, and from the menu out of the page', async ({
  page,
}) => {
  await page.goto('/favicon.svg')
  await openMenu(page)
  const entriesOnMenu = await page.evaluate(() => history.length)
  const menu = page.getByRole('button', { name: 'Lithuanian' })

  for (const way of ['Quit', 'Back']) {
    await startGame(page)

    if (way === 'Quit') {
      await page.getByRole('button', { name: 'Quit' }).click()
      await page.getByRole('dialog').getByRole('button', { name: 'Quit' }).click()
    } else {
      await skipSongs(page, 5)
      await page.getByRole('button', { name: 'New game' }).click()
      await skipSongs(page, 5)
      await expect(page.getByText('Final score')).toBeVisible()
      await page.goBack()
    }

    await expect(menu).toBeVisible()
    await expect.poll(() => page.evaluate(() => history.state as unknown)).toBeNull()
    expect(await page.evaluate(() => history.length)).toBe(entriesOnMenu + 1)
  }

  await page.goBack()
  await expect(page).toHaveURL('/favicon.svg')
})

test('two open tabs keep the best score, the options and the heard songs of both', async ({
  page,
  context,
}) => {
  test.slow()
  const otherPage = await context.newPage()
  const { gameSongs } = await fakeApple(otherPage)
  await openMenu(page)
  await startGame(page)
  await otherPage.goto('/')
  await otherPage.getByText('Endless', { exact: true }).click()
  await otherPage.getByText('5 songs', { exact: true }).click()
  await startGame(otherPage)
  const answers = gameSongs()
  await guess(otherPage, answers[0])
  await otherPage.getByRole('button', { name: 'Next song' }).click()
  await guess(otherPage, answers[1])
  await otherPage.getByRole('button', { name: 'Next song' }).click()
  await skipSongs(otherPage, 3)
  await expect(otherPage.getByText('New high score')).toBeVisible()
  await otherPage.getByRole('button', { name: 'Settings' }).click()
  await otherPage.getByText('Light', { exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await skipSongs(page, 5)
  await expect(page.getByText('Your best is 20,000')).toBeVisible()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByText('Sudden death', { exact: true }).click()

  expect(await saved(page, 'songly.highScores')).toEqual({ global: 0, lithuanian: 20_000 })
  expect(await saved(page, 'songly.settings')).toMatchObject({ theme: 'light', suddenDeath: true })
  const heard = await saved<{ lithuanian: number[] }>(page, 'songly.heardSongs')
  expect(heard.lithuanian).toEqual(expect.arrayContaining(answers.map(({ id }) => id)))
  expect(heard.lithuanian.length).toBeGreaterThan(5)
})

test('opening the menu cancels a new game that is still loading', async ({ page }) => {
  await openMenu(page)
  await startGame(page)
  let answerLookup = () => undefined as void
  const answered = new Promise<void>((resolve) => (answerLookup = resolve))
  await page.route(LOOKUP, async (route) => {
    await answered
    await route.fallback()
  })
  await skipSongs(page, 5)
  await page.getByRole('button', { name: 'New game' }).click()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Lithuanian' })).toBeEnabled()
  await page.getByRole('button', { name: 'Settings' }).click()

  answerLookup()
  await page.waitForTimeout(700)
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await expect(page.getByRole('combobox')).toHaveCount(0)
})

test('the message about a failed start goes away when the choices change', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'songly.gameOptions',
      JSON.stringify({
        length: 'endless',
        endlessDifficulties: ['impossible'],
        artists: {
          global: { rule: 'all', names: [] },
          lithuanian: { rule: 'only', names: ['Nobody'] },
        },
      }),
    ),
  )
  await openMenu(page)
  await page.getByRole('button', { name: 'Lithuanian' }).click()
  await expect(page.getByRole('alert')).toContainText('No songs match your choices')

  await page.getByText('easy', { exact: true }).click()
  await expect(page.getByRole('alert')).toBeHidden()
})

test('the result stays when the next game cannot be loaded', async ({ page }) => {
  await openMenu(page)
  await startGame(page)
  await page.route(LOOKUP, (route) => route.abort())
  await skipSongs(page, 5)
  await page.getByRole('button', { name: 'New game' }).click()

  await expect(page.getByRole('button', { name: 'New game' })).toBeEnabled()
  await expect(page.getByText('Final score')).toBeVisible()

  await page.unroute(LOOKUP)
  await page.getByRole('button', { name: 'New game' }).click()
  await expect(page.getByRole('combobox')).toBeVisible()
})

test('a page from before an update reloads when it can no longer load its files', async ({
  page,
}) => {
  let isUpdated = false
  await page.route('**/assets/lithuanian-*.js', (route) =>
    isUpdated ? route.fallback() : route.fulfill({ status: 404 }),
  )
  await openMenu(page)
  await page.getByRole('button', { name: 'Lithuanian' }).click()
  await expect(page.getByRole('alert')).toContainText('could not be loaded')

  await page.route('http://localhost:*/', async (route) => {
    isUpdated ||= route.request().resourceType() === 'document'
    const response = await route.fetch()
    const html = (await response.text()).replace(/index-[\w-]+\.js/, 'index-new.js?$&')
    await route.fulfill({ response, body: html })
  })
  await page.route('**/assets/index-new.js?*', async (route) => {
    const [address, oldName] = route.request().url().split('index-new.js?')
    await route.fulfill({ response: await route.fetch({ url: `${address}${oldName}` }) })
  })
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Lithuanian' }).click()
  await reloaded
  await startGame(page)
})

test('a double click on Quit leads to the menu and stays there', async ({ page }) => {
  await openMenu(page)
  await startGame(page)
  await page.getByRole('button', { name: 'Quit' }).click()
  const quit = page.getByRole('dialog').getByRole('button', { name: 'Quit' })
  const { x, y, width, height } = (await quit.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
  await page.mouse.dblclick(x + width / 2, y + height / 2, { delay: 40 })

  await expect(page.getByRole('button', { name: 'Lithuanian' })).toBeEnabled()
  await page.waitForTimeout(1_000)
  await expect(page.getByRole('combobox')).toBeHidden()
})

test('Escape closes the quit dialog and leaves the answer card under it open', async ({ page }) => {
  await openMenu(page)
  await startGame(page)
  await page.getByRole('button', { name: 'Skip song' }).click()
  const nextSong = page.getByRole('button', { name: 'Next song' })
  await expect(nextSong).toBeVisible()
  await page.goBack()
  const question = page.getByRole('dialog', { name: 'Quit this game?' })
  await expect(question).toBeVisible()
  await page.keyboard.press('Escape')

  await expect(question).toBeHidden()
  await expect(nextSong).toBeVisible()
})
