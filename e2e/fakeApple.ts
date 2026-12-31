import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { DIFFICULTIES, type Song } from '../src/game/song'

const SAMPLE_RATE = 8000
const PREVIEW_SECONDS = 30
const COVER = '<svg xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" /></svg>'
const ALLOW_ANY_ORIGIN = { 'Access-Control-Allow-Origin': '*' }

export const songs = JSON.parse(readFileSync('src/songs/lithuanian.json', 'utf8')) as Song[]

type FakeApple = {
  gameSongs: () => Song[]
  requestedSongs: () => Song[]
}

export async function fakeApple(page: Page): Promise<FakeApple> {
  const requested: Song[] = []

  await page.route('https://itunes.apple.com/lookup**', async (route) => {
    const ids = new URL(route.request().url()).searchParams.get('id')?.split(',').map(Number) ?? []
    requested.push(...songs.filter(({ id }) => ids.includes(id)))

    await route.fulfill({
      headers: ALLOW_ANY_ORIGIN,
      json: {
        results: ids.map((trackId) => ({
          trackId,
          previewUrl: `https://preview.test/${trackId}.wav`,
          trackViewUrl: `https://music.apple.com/song/${trackId}`,
        })),
      },
    })
  })
  await page.route('https://preview.test/**', (route) =>
    route.fulfill({ headers: ALLOW_ANY_ORIGIN, contentType: 'audio/wav', body: createTone() }),
  )
  await page.route('https://*.mzstatic.com/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: COVER }),
  )

  const gameSongs = () =>
    DIFFICULTIES.map((difficulty) => {
      const song = requested.findLast((song) => song.difficulty === difficulty)

      if (!song) {
        throw new Error(`No ${difficulty} song was requested`)
      }

      return song
    })

  return { gameSongs, requestedSongs: () => [...requested] }
}

function createTone(): Buffer {
  const sampleCount = SAMPLE_RATE * PREVIEW_SECONDS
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

  for (let sample = 0; sample < sampleCount; sample++) {
    const seconds = sample / SAMPLE_RATE
    const volume = 0.3 + 0.7 * Math.abs(Math.sin(seconds * 9) * Math.cos(seconds * 2.3))
    wav.writeInt16LE(Math.sin(seconds * 440 * 2 * Math.PI) * volume * 12_000, 44 + sample * 2)
  }

  return wav
}
