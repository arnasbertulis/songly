import { expect, test, type Page } from '@playwright/test'
import type { Song } from '../src/game/song'
import { fakeApple, songs } from './fakeApple'

async function startLithuanianGame(page: Page): Promise<Song[]> {
  const { gameSongs } = await fakeApple(page)

  await page.goto('/')
  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
  await page
    .getByRole('slider', { name: 'Song position' })
    .evaluate((slider) => Promise.all(slider.getAnimations().map(({ finished }) => finished)))

  return gameSongs()
}

async function guess(page: Page, song: Song) {
  await page.getByRole('combobox').fill(`${song.title} ${song.artist}`)
  await page
    .getByRole('option')
    .filter({ has: page.getByText(song.title, { exact: true }) })
    .first()
    .click()
}

test('guessing every song at once scores 50,000 and saves the high score', async ({ page }) => {
  test.slow()
  const answers = await startLithuanianGame(page)

  for (const [index, song] of answers.entries()) {
    await guess(page, song)
    const card = page.getByRole('dialog', { name: song.title })
    await expect(card.getByText('10,000', { exact: true })).toBeVisible()
    await expect(card.getByRole('button', { name: 'Stop' })).toBeVisible()
    await page
      .getByRole('button', { name: index === answers.length - 1 ? 'See your score' : 'Next song' })
      .click()
  }

  await expect(page.getByText('50,000', { exact: true })).toBeVisible()
  await expect(page.getByText('New high score')).toBeVisible()
  await page.getByText(answers[0]?.title ?? '').evaluate((title) => {
    title.textContent = 'A very long song title '.repeat(10)
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  await page.reload()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.getByText('Best 50,000')).toBeVisible()
})

test('giving up in sudden death asks first, then ends the game and offers a new one', async ({
  page,
}) => {
  await fakeApple(page)
  await page.goto('/')
  await page.getByText('Sudden death').click()
  await page.getByText('Lithuanian', { exact: true }).click()
  await page.getByRole('button', { name: 'Give up' }).click()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()

  await page.getByRole('button', { name: 'Give up' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Give up' }).click()
  await expect(page.getByText('Game over')).toBeVisible()
  await expect(page.getByRole('dialog').getByText('0 points')).toBeVisible()

  await page.getByRole('button', { name: 'New game' }).click()
  await expect(page.getByRole('button', { name: 'Give up' })).toBeVisible()

  await page.getByRole('button', { name: 'Give up' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Give up' }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await expect(page.getByRole('button', { name: 'Lithuanian' })).toBeVisible()
})

test('dragging ahead only costs points after pressing play', async ({ page }) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })
  const box = await slider.boundingBox()

  if (!box) {
    throw new Error('The waveform is not on the page')
  }

  const middle = box.y + box.height / 2
  await page.mouse.move(box.x + box.width * 0.25, middle)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.3, middle + 200, { steps: 5 })
  await page.mouse.move(box.x + box.width * 0.5, middle, { steps: 5 })
  await page.mouse.up()

  await expect(slider).toHaveAttribute('aria-valuenow', '7.5')
  await expect(page.getByText('if you play this')).toBeVisible()
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('')

  await slider.press('Home')
  await expect(page.getByText('10,000 points if you guess now')).toBeVisible()

  await slider.click({ position: { x: box.width * Math.sqrt(5 / 30) + 6, y: box.height / 2 } })
  await page.getByRole('button', { name: 'Play to 5s' }).click()
  await expect(page.getByText('5,199 points if you guess now')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
})

test('dragging does not move or resize anything below the waveform', async ({ page }) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })
  const width = (await slider.boundingBox())?.width ?? 0
  const layout = () =>
    page.locator('main button, main input, main p').evaluateAll((elements) =>
      elements.map((element) => {
        const { top, width, height } = element.getBoundingClientRect()

        return element.tagName === 'P' ? [top, height] : [top, width, height]
      }),
    )
  const before = await layout()

  for (const share of [0.21, 0.48, 0.77, 0.99]) {
    await slider.click({ position: { x: width * share, y: 20 } })
    expect(await layout()).toEqual(before)
  }
})

test('any unfinished difficulty can be played next without losing the others', async ({ page }) => {
  const answers = await startLithuanianGame(page)
  const insaneSong = answers.find(({ difficulty }) => difficulty === 'insane') as Song

  await page.getByRole('button', { name: '+0.5s' }).click()
  await page.getByRole('button', { name: 'insane' }).click()
  await expect(page.getByText('10,000 points if you guess now')).toBeVisible()
  await guess(page, insaneSong)
  await page.getByRole('button', { name: 'Next song' }).click()

  await expect(page.getByRole('button', { name: 'insane' })).toBeHidden()
  await page.getByRole('button', { name: 'easy' }).click()
  await expect(page.getByText('7,801 points if you guess now')).toBeVisible()
})

test('nudging the marker unlocks hundredths of a second', async ({ page }) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })
  const box = await slider.boundingBox()

  if (!box) {
    throw new Error('The waveform is not on the page')
  }

  const marker = box.x + box.width * Math.sqrt(0.1 / 30)
  const middle = box.y + box.height / 2
  await page.mouse.move(marker, middle)
  await page.mouse.down()
  await expect(slider).toHaveAttribute('aria-valuenow', '0.1')
  await page.mouse.move(marker + box.width * 0.0106, middle)
  await page.mouse.up()
  await expect(slider).toHaveAttribute('aria-valuenow', '0.14')

  await slider.press('ArrowLeft')
  await page.getByRole('button', { name: 'Play to 0.13s' }).click()
  await expect(page.getByText('9,678 points if you guess now')).toBeVisible()
})

test('the unlock button adds time and a wrong guess costs 500 points', async ({ page }) => {
  const [answer] = await startLithuanianGame(page)
  const wrongSong = songs.find(({ artistId }) => artistId !== answer?.artistId)

  await page.getByRole('button', { name: '+0.5s' }).click()
  await expect(page.getByText('7,801 points if you guess now')).toBeVisible()

  await guess(page, wrongSong as Song)
  await expect(page.getByText('That costs 500 points')).toBeVisible()
  await expect(page.getByText('7,301 points if you guess now')).toBeVisible()
})

test('settings change the theme and language and are remembered', async ({ page }) => {
  await fakeApple(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByText('Light', { exact: true }).click()
  await page.getByText('Lietuvių', { exact: true }).click()
  await page.getByRole('button', { name: 'Uždaryti' }).click()
  await page.reload()

  await expect(page.getByRole('button', { name: 'Lietuviškos' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('the answer card stays open after guessing with Enter', async ({ page }) => {
  const [answer] = await startLithuanianGame(page)
  const { title, artist } = answer as Song

  await page.getByRole('combobox').fill(`${title} ${artist}`)
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.getByRole('dialog', { name: title })).toBeVisible()
  await page.waitForTimeout(700)
  await expect(page.getByRole('dialog', { name: title })).toBeVisible()

  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('listitem').filter({ hasText: 'normal' })).toBeFocused()
})

test('closing a dialog returns the focus to the button that opened it', async ({ page }) => {
  await startLithuanianGame(page)
  const quit = page.getByRole('button', { name: 'Quit' })

  await quit.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Keep playing' }).press('Enter')
  await expect(quit).toBeFocused()
})

test('the lower edge of the marker handle can be dragged', async ({ page }) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })
  const box = await slider.boundingBox()

  if (!box) {
    throw new Error('The waveform is not on the page')
  }

  await page.mouse.move(box.x + box.width * Math.sqrt(0.1 / 30), box.y + box.height + 7)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 7, { steps: 5 })
  await page.mouse.up()
  await expect(slider).toHaveAttribute('aria-valuenow', /^7\.5/)
})

test('Lithuanian texts fit on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await startLithuanianGame(page)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByText('Lietuvių', { exact: true }).click()
  await page.getByRole('button', { name: 'Uždaryti' }).click()
  await page.getByText('0 taškų', { exact: true }).evaluate((points) => {
    points.textContent = '40\u00a0000 taškų'
  })

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  const middle = async (name: string) => {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox()

    return box && box.y + box.height / 2
  }
  expect(await middle('Praleisti')).toBeCloseTo((await middle('Groti')) ?? 0, 1)
})

test('the answer card ignores the second click of a double click', async ({ page }) => {
  const [answer] = await startLithuanianGame(page)
  const { title } = answer as Song

  await guess(page, answer as Song)
  const next = await page.getByRole('button', { name: 'Next song' }).boundingBox()
  await page.mouse.click((next?.x ?? 0) + 40, (next?.y ?? 0) + 20)

  await expect(page.getByRole('dialog', { name: title })).toBeVisible()
})

test('the volume slider changes the sound and is remembered', async ({ page }) => {
  await page.addInitScript(() => {
    window.GainNode = class extends GainNode {
      override connect(target: AudioNode | AudioParam): AudioNode {
        if (target instanceof AudioDestinationNode) {
          Object.assign(window, { output: this })
        }

        return super.connect(target as AudioNode)
      }
    }
  })
  const loudness = () =>
    page.evaluate(() => (window as unknown as { output: GainNode }).output.gain.value)

  await startLithuanianGame(page)
  const button = page.getByRole('button', { name: 'Volume' })
  const slider = page.getByRole('slider', { name: 'Volume' })

  await page.getByRole('button', { name: 'Play', exact: true }).click()
  expect(await loudness()).toBe(1)

  await button.click()
  await slider.fill('0.5')
  await page.getByRole('button', { name: '+0.5s' }).click()
  await expect(slider).toBeHidden()
  await expect.poll(loudness).toBeCloseTo(0.25, 2)

  await page.reload()
  await button.click()
  await expect(slider).toHaveValue('0.5')
  await page.keyboard.press('Escape')
  await expect(slider).toBeHidden()
  await expect(button).toBeFocused()
})

test('the unlock button plays the song from the start', async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioBufferSourceNode = class extends AudioBufferSourceNode {
      override start(when?: number, from?: number, duration?: number) {
        Object.assign(window, { played: [from, duration] })
        super.start(when, from, duration)
      }
    }
  })
  await startLithuanianGame(page)
  await page.getByRole('button', { name: '+0.5s' }).click()
  await page.getByRole('button', { name: '+0.5s' }).click()

  expect(await page.evaluate(() => (window as unknown as { played: number[] }).played)).toEqual([
    0, 1.1,
  ])
})

test('the waveform moves with the music and rests afterwards', async ({ page }) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })
  const scales = () =>
    slider.locator('i').evaluateAll((bars) => bars.map((bar) => bar.style.scale).join())

  await slider.press('PageUp')
  await slider.press('PageUp')
  await page.getByRole('button', { name: 'Play to 2.1s' }).click()
  await expect.poll(async () => new Set((await scales()).split(',')).size).toBeGreaterThan(1)
  const earlier = await scales()
  await expect.poll(scales).not.toBe(earlier)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect.poll(async () => new Set((await scales()).split(','))).toEqual(new Set(['']))
})

test('unlocked bars never get thinner while a song plays', async ({ page }) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })

  await slider.press('PageUp')
  await page.getByRole('button', { name: 'Play to 1.1s' }).click()

  const lowest = await slider.evaluate(async (timeline) => {
    const scales: number[] = []

    for (let frame = 0; frame < 30; frame++) {
      await new Promise(requestAnimationFrame)
      timeline
        .querySelectorAll('i')
        .forEach((bar) => scales.push(Number(bar.style.scale.split(' ')[1] ?? 1)))
    }

    return Math.min(...scales)
  })

  expect(lowest).toBeGreaterThanOrEqual(1)
})

test('choosing difficulties does not move them', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Endless', { exact: true }).click()
  const choices = page.getByRole('group', { name: 'Difficulties' }).locator('label')
  const places = () =>
    choices.evaluateAll((labels) =>
      labels.map((label) => {
        const { x, y, width } = label.getBoundingClientRect()

        return [x, y, width]
      }),
    )
  const before = await places()

  await choices.filter({ hasText: 'hard' }).click()
  await choices.filter({ hasText: 'impossible' }).click()

  expect(await places()).toEqual(before)
})

test('an endless game keeps going in the chosen difficulty until it is ended', async ({ page }) => {
  const { requestedSongs } = await fakeApple(page)
  await page.goto('/')
  await page.getByText('Endless', { exact: true }).click()
  for (const difficulty of ['easy', 'normal', 'insane', 'impossible']) {
    await page.getByText(difficulty, { exact: true }).click()
  }
  await page.getByText('Lithuanian', { exact: true }).click()

  for (const songNumber of [1, 2, 3, 4, 5, 6]) {
    await expect(page.getByText(`Song ${songNumber}`, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Skip song' }).click()
    await page
      .getByRole('button', { name: songNumber < 6 ? 'Next song' : 'End game' })
      .last()
      .click()
  }

  await expect(page.getByText('0 of 6 songs guessed')).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(6)
  expect(
    new Set(
      requestedSongs()
        .slice(-10)
        .map(({ difficulty }) => difficulty),
    ),
  ).toEqual(new Set(['hard']))
})

test('a game can be limited to chosen artists', async ({ page }) => {
  const { requestedSongs } = await fakeApple(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'All artists' }).click()
  await page.getByRole('dialog').getByText('Lithuanian', { exact: true }).click()
  await page.getByText('Only', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Find an artist' }).fill('foj')
  await page.getByRole('listitem').getByText('Foje', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove Foje' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'Chosen artists' })).toBeVisible()
  await page.getByRole('button', { name: 'Lithuanian Only 1 artist' }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
  expect(
    new Set(
      requestedSongs()
        .slice(-5)
        .map(({ artist }) => artist),
    ),
  ).toEqual(new Set(['Foje']))

  await page.reload()
  await page.getByRole('button', { name: 'Quit' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Quit' }).click()
  await expect(page.getByText('Only 1 artist', { exact: true })).toBeVisible()
})

test('the next game is loaded before it is asked for', async ({ page }) => {
  const { requestedSongs } = await fakeApple(page)
  await page.goto('/')
  await page.getByText('Sudden death').click()
  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
  const songsBefore = requestedSongs().length

  await page.getByRole('button', { name: 'Give up' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Give up' }).click()
  await expect.poll(() => requestedSongs().length).toBe(songsBefore + 5)

  await page.getByRole('button', { name: 'New game' }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
  expect(requestedSongs()).toHaveLength(songsBefore + 5)
})

test('starting right away loads only one set of songs', async ({ page }) => {
  const { requestedSongs } = await fakeApple(page)
  await page.goto('/')
  await page.getByText('Lithuanian', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
  await page.waitForTimeout(500)

  expect(requestedSongs()).toHaveLength(5)
})

test('time labels do not overlap on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await startLithuanianGame(page)
  const labels = await page
    .getByRole('slider', { name: 'Song position' })
    .locator('span')
    .filter({ hasText: /^[\d.]+s$/ })
    .evaluateAll((elements) =>
      elements.map((element) => {
        const range = document.createRange()
        range.selectNodeContents(element.lastChild as Node)
        const { left, right, top } = range.getBoundingClientRect()

        return { left, right, top }
      }),
    )

  expect(labels.filter(({ right }) => right > 0)).toHaveLength(5)
  for (const [index, label] of labels.entries()) {
    const next = labels.slice(index + 1).find(({ right }) => right > 0)
    expect(label.right).toBeLessThan(next?.left ?? Infinity)
  }
})

test('a cover comes from another server when the first one does not answer', async ({ page }) => {
  await startLithuanianGame(page)
  await page.route('https://is1-ssl.mzstatic.com/**', () => undefined)
  await page.getByRole('button', { name: 'Skip song' }).click()

  await expect
    .poll(() =>
      page
        .getByRole('dialog')
        .locator('img')
        .evaluateAll((covers: HTMLImageElement[]) =>
          Math.max(...covers.map(({ naturalWidth }) => naturalWidth)),
        ),
    )
    .toBeGreaterThan(0)
})

test('a computer keyboard is enough to listen and guess', async ({ page }) => {
  const [answer] = await startLithuanianGame(page)
  const { title, artist } = answer as Song
  const search = page.getByRole('combobox')

  await page.getByRole('button', { name: '+0.5s' }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible()
  await expect(page.getByText('7,801 points if you guess now')).toBeVisible()

  await page.keyboard.type('labas')
  await expect(search).toHaveValue('labas')
  await search.fill(`${title} ${artist}`)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: title })).toBeVisible()
})

test('the marker can be dragged while the game slides in', async ({ page }) => {
  await fakeApple(page)
  await page.goto('/')
  await page.getByText('Lithuanian', { exact: true }).click()
  const slider = page.getByRole('slider', { name: 'Song position' })

  await slider.evaluate((element) =>
    element.getAnimations().forEach((motion) => {
      motion.pause()
      motion.currentTime = 250
    }),
  )
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
  await slider.click({ trial: true })
  const box = await slider.boundingBox()
  await page.mouse.click((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + 20)

  await expect(slider).toHaveAttribute('aria-valuenow', /^7\.5/)
})

test('the sound device is awake before the first play', async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioBufferSourceNode = class extends AudioBufferSourceNode {
      override start(when = 0, offset?: number, duration?: number) {
        document.documentElement.dataset.firstSound ??= `${this.context.state} ${when >= 0.4}`
        super.start(when, offset, duration)
      }
    }
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options)
        Object.assign(window, { soundDevice: this })
      }
    }
  })
  await startLithuanianGame(page)
  await page.waitForFunction(
    () => (window as unknown as { soundDevice?: AudioContext }).soundDevice?.state === 'running',
  )
  await page.getByRole('button', { name: 'Play', exact: true }).click()

  await expect(page.locator('html')).toHaveAttribute('data-first-sound', 'running true')
})

test('finished songs keep to their own place in the row', async ({ page }) => {
  await startLithuanianGame(page)
  await page.getByRole('button', { name: 'Skip song' }).click()
  await page.getByRole('button', { name: 'Next song' }).click()
  const slots = page.getByRole('main').getByRole('listitem')

  await expect(slots).toHaveCount(5)
  await expect(slots.first()).toContainText('Skipped')
  const overlaps = await slots.evaluateAll((items) =>
    items.filter((item, index) => {
      const next = items[index + 1]?.getBoundingClientRect().left ?? innerWidth
      const contents = [...item.querySelectorAll('span')]

      return contents.some((content) => content.getBoundingClientRect().right > next)
    }),
  )
  expect(overlaps).toHaveLength(0)
})

test('the menu shows the best score as a share of 50,000', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('songly.highScores', JSON.stringify({ global: 25_000, lithuanian: 0 })),
  )
  await page.goto('/')
  const lane = page.getByRole('button', { name: 'Global Best 25,000' })

  await expect(lane.locator('.waiting-bar')).toHaveCount(40)
})

test('search results open below the search box and stay on the screen', async ({ page }) => {
  await startLithuanianGame(page)
  const search = page.getByRole('combobox')

  await search.fill('a')
  await expect(async () => {
    const box = await search.boundingBox()
    const list = await page.getByRole('listbox').boundingBox()
    const searchBottom = (box?.y ?? 0) + (box?.height ?? 0)

    expect(list?.y).toBeGreaterThanOrEqual(searchBottom - 1)
    expect((list?.height ?? 1) % 48).toBeCloseTo(0, 1)
    expect((list?.y ?? 0) + (list?.height ?? 0)).toBeLessThanOrEqual(
      await page.evaluate(() => innerHeight - 56),
    )
  }).toPass()

  await expect(page.getByRole('button', { name: 'Skip song' })).toBeHidden()
  await page.mouse.click(5, (page.viewportSize()?.height ?? 0) - 5)
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Skip song' })).toBeVisible()
  await expect(page.getByRole('slider', { name: 'Song position' })).toBeVisible()
})

test('the locked part of the waveform looks the same for every song', async ({ page }) => {
  const lockedBars = () =>
    page
      .getByRole('slider', { name: 'Song position' })
      .locator('i:not([data-unlocked])')
      .evaluateAll((bars) => bars.map((bar) => bar.style.height).join())

  await startLithuanianGame(page)
  const first = await lockedBars()
  await page.getByRole('button', { name: 'Skip song' }).click()
  await page.getByRole('button', { name: 'Next song' }).click()

  expect(await lockedBars()).toBe(first)
})

test('the bars keep their moving colours when stopped and never outgrow the marker', async ({
  page,
}) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })
  const bars = slider.locator('i[data-unlocked]')

  await expect(bars.first()).toHaveCSS('animation-play-state', 'running')
  await page.getByRole('button', { name: '+0.5s' }).click()

  const isTooTall = await slider.evaluate(async (element) => {
    const { height } = element.getBoundingClientRect()
    const unlockedBars = [...element.querySelectorAll('i[data-unlocked]')]

    for (let frame = 0; frame < 30; frame++) {
      await new Promise(requestAnimationFrame)

      if (unlockedBars.some((bar) => bar.getBoundingClientRect().height > height)) {
        return true
      }
    }

    return false
  })
  expect(isTooTall).toBe(false)
})

test('the logo leads to the menu, but asks before leaving a game', async ({ page }) => {
  await startLithuanianGame(page)
  const logo = page.getByRole('button', { name: 'Songly' })

  await logo.click()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()

  await logo.click()
  await page.getByRole('dialog').getByRole('button', { name: 'Quit' }).click()
  await expect(page.getByRole('button', { name: 'Global' })).toBeVisible()
})

test('unlocked bars end at the marker', async ({ page }) => {
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })

  for (let second = 0; second < 5; second++) {
    await slider.press('PageUp')
  }
  await page.getByRole('button', { name: 'Play to 5.1s' }).click()

  const distance = await slider.evaluate((element) => {
    const { left, width } = element.getBoundingClientRect()
    const lastBar = [...element.querySelectorAll('i[data-unlocked]')].at(-1)

    return left + width * Math.sqrt(5.1 / 30) - (lastBar?.getBoundingClientRect().right ?? 0)
  })
  expect(Math.abs(distance)).toBeLessThan(10)
})
