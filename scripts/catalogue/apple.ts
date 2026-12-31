import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import type { Country } from '../../src/game/song.ts'
import type { AppleSong } from './matching.ts'

const CACHE_FOLDER = '.cache/apple'
const REQUEST_INTERVAL_MS = 3_100
const RETRY_DELAY_MS = 60_000
const MAX_ATTEMPTS = 5

let nextRequestAt = 0

export function searchByArtist(artist: string, country: Country): Promise<AppleSong[]> {
  return search({ term: artist, attribute: 'artistTerm', limit: '200', country })
}

export function searchByTitle(artist: string, title: string, country: Country) {
  return search({ term: `${artist} ${title}`, limit: '25', country })
}

export function fetchTopSongs(artistId: number, country: Country) {
  return fetchSongs('lookup', { id: String(artistId), limit: '200', country })
}

export function fetchSongsById(ids: number[], country: Country) {
  return fetchSongs('lookup', { id: ids.join(), country })
}

function search(parameters: Record<string, string>) {
  return fetchSongs('search', { ...parameters, media: 'music' })
}

async function fetchSongs(
  endpoint: string,
  parameters: Record<string, string>,
): Promise<AppleSong[]> {
  const query = new URLSearchParams({ ...parameters, entity: 'song' }).toString()
  const cacheFile = `${CACHE_FOLDER}/${createHash('sha1').update(query).digest('hex')}.json`
  const cached = await readFile(cacheFile, 'utf8').catch(() => undefined)

  if (cached !== undefined) {
    return JSON.parse(cached) as AppleSong[]
  }

  const songs = await request(`https://itunes.apple.com/${endpoint}?${query}`)
  await mkdir(CACHE_FOLDER, { recursive: true })
  await writeFile(cacheFile, JSON.stringify(songs))

  return songs
}

async function request(url: string): Promise<AppleSong[]> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    await wait(Math.max(0, nextRequestAt - Date.now()))
    nextRequestAt = Date.now() + REQUEST_INTERVAL_MS

    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) }).catch(
      () => undefined,
    )

    if (response?.ok) {
      const { results } = (await response.json()) as { results: Partial<AppleSong>[] }
      return results
        .filter(isSong)
        .map(({ trackId, trackName, artistId, artistName, previewUrl, artworkUrl100 }) => ({
          trackId,
          trackName,
          artistId,
          artistName,
          previewUrl,
          artworkUrl100,
        }))
    }

    console.warn(`Apple responded with ${response?.status ?? 'no answer'}, waiting to retry`)
    await wait(RETRY_DELAY_MS)
  }

  throw new Error(`Apple did not answer ${url}`)
}

function isSong(result: Partial<AppleSong>): result is AppleSong {
  return result.trackId !== undefined
}
