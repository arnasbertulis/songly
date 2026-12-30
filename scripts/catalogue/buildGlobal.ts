import type { Country, Difficulty, Song } from '../../src/game/song.ts'
import { createSong } from './createSong.ts'
import { fetchChart } from './charts.ts'
import { findSong } from './findSong.ts'
import { removeDuplicates, type AppleSong, type ChartSong } from './matching.ts'
import { saveSongs } from './saveSongs.ts'

const DIFFICULTY_SIZES: [Difficulty, number][] = [
  ['easy', 500],
  ['normal', 750],
  ['hard', 1_000],
  ['insane', 1_250],
  ['impossible', 1_500],
]
const difficulties = DIFFICULTY_SIZES.flatMap(([difficulty, size]) =>
  Array<Difficulty>(size).fill(difficulty),
)

const charts = await Promise.all([
  fetchChart('songs.html'),
  fetchChart('country/global_weekly_totals.html'),
])
const chartSongs = removeDuplicates(charts.flat())
const songs = new Map<number, Song>()

for (const [index, chartSong] of chartSongs.entries()) {
  const difficulty = difficulties[songs.size]

  if (!difficulty) {
    break
  }

  const { match, country } = await findOnApple(chartSong)

  if (match && !songs.has(match.trackId)) {
    songs.set(match.trackId, createSong(match, country, difficulty))
  } else {
    console.warn(`No match for ${chartSong.artist} - ${chartSong.title}`)
  }

  if ((index + 1) % 100 === 0) {
    console.log(`Checked ${index + 1} songs, found ${songs.size}`)
  }
}

await saveSongs('src/songs/global.json', [...songs.values()])

async function findOnApple(song: ChartSong): Promise<{ match?: AppleSong; country: Country }> {
  const match = await findSong(song, 'us')

  return match ? { match, country: 'us' } : { match: await findSong(song, 'gb'), country: 'gb' }
}
