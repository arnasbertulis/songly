import { expect, test, type Page } from '@playwright/test'
import { fakeApple } from './fakeApple'

const SAMPLE_RATE = 8000
const SILENT_SECONDS = 2
const ALLOW_ANY_ORIGIN = { 'Access-Control-Allow-Origin': '*' }

async function startLithuanianGame(page: Page) {
  await page.goto('/')
  await page.getByText('Lithuanian', { exact: true }).click()
}

function shortenTimeLimits(page: Page) {
  return page.addInitScript(() => {
    const createSignal = AbortSignal.timeout.bind(AbortSignal)
    AbortSignal.timeout = () => createSignal(1_000)
  })
}

test('a song that starts with silence is played from its first sound', async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioBufferSourceNode = class extends AudioBufferSourceNode {
      override start(when?: number, from?: number, duration?: number) {
        const firstSamples = this.buffer?.getChannelData(0).slice(0, 800) ?? []
        Object.assign(window, { loudestStart: Math.max(...firstSamples) })
        super.start(when, from, duration)
      }
    }
  })
  await fakeApple(page)
  await page.route('https://preview.test/**', (route) =>
    route.fulfill({ headers: ALLOW_ANY_ORIGIN, body: createToneAfterSilence() }),
  )
  await startLithuanianGame(page)
  const slider = page.getByRole('slider', { name: 'Song position' })
  const play = page.getByRole('button', { name: 'Play', exact: true })
  const stop = page.getByRole('button', { name: 'Stop' })

  await play.click()
  expect(
    await page.evaluate(() => (window as unknown as { loudestStart: number }).loudestStart),
  ).toBeGreaterThan(0.3)

  await slider.press('End')
  await page.getByRole('button', { name: 'Play to 30s' }).click()
  await stop.click()

  // The sound now ends after 28 seconds, so a marker behind that starts again from the beginning.
  await slider.press('PageDown')
  await page.getByRole('button', { name: 'Play from 29s' }).click()
  await page.waitForTimeout(500)
  await stop.click()

  for (let step = 0; step < 3; step++) {
    await slider.press('PageDown')
  }
  await page.getByRole('button', { name: 'Play from 27s' }).click()
  await expect(play).toBeVisible()
  await expect(stop).toBeHidden()
})

test('a song lookup without an answer ends with a message', async ({ page }) => {
  await shortenTimeLimits(page)
  await fakeApple(page)
  await page.route('https://itunes.apple.com/lookup**', () => undefined)
  await startLithuanianGame(page)

  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Lithuanian' })).toBeEnabled()
})

test('a preview without an answer can be loaded again', async ({ page }) => {
  await shortenTimeLimits(page)
  await fakeApple(page)
  const hang = () => undefined
  await page.route('https://preview.test/**', hang)
  await startLithuanianGame(page)
  const retry = page.getByRole('button', { name: 'Try again' })

  await expect(retry).toBeVisible()
  await page.unroute('https://preview.test/**', hang)
  await retry.click()
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeEnabled()
})

test('a slow cover is shown as soon as the first server answers', async ({ page }) => {
  await fakeApple(page)
  await startLithuanianGame(page)
  await page.route('https://*.mzstatic.com/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3_000))
    await route.fallback()
  })
  await page.getByRole('button', { name: 'Skip song' }).click()
  const covers = page.getByRole('dialog').locator('img')

  await expect(covers).toHaveCount(2)
  await expect(covers).toHaveCount(1)
  await expect(covers).toHaveAttribute('src', /is1-ssl/)
})

function createToneAfterSilence(): Buffer {
  const sampleCount = SAMPLE_RATE * 30
  const wav = Buffer.alloc(44 + sampleCount * 2)

  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + sampleCount * 2, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(SAMPLE_RATE, 24)
  wav.writeUInt32LE(SAMPLE_RATE * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(sampleCount * 2, 40)

  for (let sample = SAMPLE_RATE * SILENT_SECONDS; sample < sampleCount; sample++) {
    const seconds = sample / SAMPLE_RATE
    wav.writeInt16LE(Math.sin(seconds * 440 * 2 * Math.PI) * 15_000, 44 + sample * 2)
  }

  return wav
}
