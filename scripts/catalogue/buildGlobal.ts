import type { Country, Difficulty } from '../../src/game/song.ts'
import { addCovers } from './addCovers.ts'
import { fetchAllTimeChart, fetchWeeklyChart, isMusic } from './charts.ts'
import { createSong, type SongDraft } from './createSong.ts'
import { findSong } from './findSong.ts'
import { recordingKey, removeDuplicates, type AppleSong, type ChartSong } from './matching.ts'
import { saveSongs } from './saveSongs.ts'
import { findStreams } from './streams.ts'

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

const charts = await Promise.all([fetchAllTimeChart(), fetchWeeklyChart()])
const chartSongs = removeDuplicates(charts.flat().filter(isMusic))
const songs = new Map<string, SongDraft>()

for (const [index, chartSong] of chartSongs.entries()) {
  const difficulty = difficulties[songs.size]

  if (!difficulty) {
    break
  }

  const { match, country } = await findOnApple(chartSong)
  const key = match && recordingKey(match)

  if (key && !songs.has(key)) {
    songs.set(key, {
      ...createSong(match, country, difficulty),
      streams: await findStreams(chartSong),
    })
  } else {
    console.warn(`No match for ${chartSong.artist} - ${chartSong.title}`)
  }

  if ((index + 1) % 100 === 0) {
    console.log(`Checked ${index + 1} songs, found ${songs.size}`)
  }
}

await saveSongs('src/songs/global.json', await addCovers([...songs.values()]))

async function findOnApple(song: ChartSong): Promise<{ match?: AppleSong; country: Country }> {
  const match = await findSong(song, 'us')

  return match ? { match, country: 'us' } : { match: await findSong(song, 'gb'), country: 'gb' }
}
