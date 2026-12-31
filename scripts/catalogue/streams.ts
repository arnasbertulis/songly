import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { fetchArtistPage, type RankedSong, type StreamedTitle } from './charts.ts'
import { songKey } from './matching.ts'

const CACHE_FOLDER = '.cache/streams'
const REQUEST_INTERVAL_MS = 700

export async function findStreams(song: RankedSong): Promise<number | undefined> {
  if (song.streams !== undefined || !song.artistPageId) {
    return song.streams
  }

  return streamsOf(song, await fetchArtistSongs(song.artistPageId))
}

export function streamsOf(song: RankedSong, artistSongs: StreamedTitle[]): number | undefined {
  const { artist, chartStreams = 0 } = song
  const sameSong = artistSongs.filter(
    ({ title, streams }) =>
      streams >= chartStreams &&
      songKey({ artist, title }) === songKey({ artist, title: song.title }),
  )

  return sameSong.length > 0 ? Math.max(...sameSong.map(({ streams }) => streams)) : undefined
}

async function fetchArtistSongs(artistPageId: string): Promise<StreamedTitle[]> {
  const cacheFile = `${CACHE_FOLDER}/${artistPageId}.json`
  const cached = await readFile(cacheFile, 'utf8').catch(() => undefined)

  if (cached !== undefined) {
    return JSON.parse(cached) as StreamedTitle[]
  }

  await wait(REQUEST_INTERVAL_MS)
  const songs = await fetchArtistPage(artistPageId)
  await mkdir(CACHE_FOLDER, { recursive: true })
  await writeFile(cacheFile, JSON.stringify(songs))

  return songs
}
