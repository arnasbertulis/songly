import { describe, expect, test } from 'vitest'
import { DIFFICULTIES, type Song } from '../game/song'
import { createTestSong } from '../testSong'
import { pickEndless, pickGame } from './pickSongs'

const songs: Song[] = DIFFICULTIES.flatMap((difficulty, index) =>
  [1, 2].map((number) =>
    createTestSong({
      id: index * 10 + number,
      performers: [number === 1 ? 'Foje' : `Artist ${index}`],
      difficulty,
    }),
  ),
)
const pickFirst = () => 0
const nothingHeard = { heardIds: new Set<number>(), uniqueArtists: false, random: pickFirst }
const ids = (picked: Song[]) => picked.map(({ id }) => id)
const difficulties = (picked: Song[]) => picked.map(({ difficulty }) => difficulty)

describe('a game of five songs', () => {
  test('has one song per difficulty, from easy to impossible', () => {
    expect(difficulties(pickGame(songs, nothingHeard))).toEqual(DIFFICULTIES)
  })

  test('uses each artist once when asked to, even when Apple lists them twice', () => {
    const splitArtist = songs.map((song) => ({ ...song, artistId: song.id }))
    const picked = pickGame(splitArtist, { ...nothingHeard, uniqueArtists: true })

    expect(picked.filter(({ performers }) => performers.includes('Foje'))).toHaveLength(1)
  })

  test('counts a duet as a song by both artists', () => {
    const duet = createTestSong({ id: 99, performers: ['Jazzu', 'Foje'], difficulty: 'normal' })
    const picked = pickGame([duet, ...songs], { ...nothingHeard, uniqueArtists: true })

    expect(ids(picked)).not.toContain(99)
  })

  test('allows an artist to repeat otherwise', () => {
    expect(ids(pickGame(songs, nothingHeard))).toEqual([1, 11, 21, 31, 41])
  })

  test('avoids songs that were already heard until every one was heard', () => {
    expect(pickGame(songs, { ...nothingHeard, heardIds: new Set([1]) })[0]?.id).toBe(2)
    expect(pickGame(songs, { ...nothingHeard, heardIds: new Set([1, 2]) })[0]?.id).toBe(1)
  })

  test('fills missing difficulties with other songs, without repeating one', () => {
    const fewSongs = songs.filter(({ difficulty }) => ['easy', 'hard'].includes(difficulty))

    expect(ids(pickGame(fewSongs, { ...nothingHeard, uniqueArtists: true }))).toEqual([
      1, 2, 22, 21,
    ])
    expect(pickGame([], nothingHeard)).toEqual([])
  })
})

describe('endless songs', () => {
  test('mix the chosen difficulties evenly', () => {
    expect(new Set(difficulties(pickEndless(songs, DIFFICULTIES, nothingHeard))).size).toBe(5)
    expect(new Set(difficulties(pickEndless(songs, ['hard'], nothingHeard)))).toEqual(
      new Set(['hard']),
    )
  })

  test('repeat a song only after all the others', () => {
    const playedSongs = songs.filter(({ id }) => id === 21)

    expect(ids(pickEndless(songs, ['hard'], { ...nothingHeard, playedSongs })).slice(0, 2)).toEqual([
      22, 21,
    ])
  })

  test('repeat the song played longest ago', () => {
    const [first, second, third] = [1, 2, 3].map((id) => createTestSong({ id })) as [
      Song,
      Song,
      Song,
    ]
    const options = { ...nothingHeard, playedSongs: [third, first, second, third] }

    expect(ids(pickEndless([first, second, third], ['easy'], options))).toEqual([1, 2, 3, 1, 2])
  })

  test('come from another chosen difficulty before one repeats', () => {
    const fewSongs = songs.filter(({ id }) => [1, 21, 22].includes(id))
    const picked = ids(pickEndless(fewSongs, ['easy', 'hard'], nothingHeard))

    expect(new Set(picked.slice(0, 3)).size).toBe(3)
    expect(picked.slice(3)).toEqual(picked.slice(0, 2))
  })

  test('are empty when no song fits', () => {
    expect(pickEndless([], DIFFICULTIES, nothingHeard)).toEqual([])
  })
})
