import { expect, test } from 'vitest'
import { DIFFICULTIES } from '../game/song'
import { createTestSong } from '../testSong'
import { pickSongs } from './pickSongs'

const songs = DIFFICULTIES.flatMap((difficulty, index) =>
  [1, 2].map((artistId) =>
 createTestSong({
    id: index * 10 + artistId,
    title: `${difficulty} ${artistId}`,
    artist: `Artist ${artistId}`,
    artistId: artistId === 1 ? 1 : index + 2,
    difficulty,
  })),
)
const pickFirst = () => 0

test('picks one song per difficulty, from easy to impossible', () => {
  const picked = pickSongs(songs, { heardIds: new Set(), uniqueArtists: false })

  expect(picked.map(({ difficulty }) => difficulty)).toEqual(DIFFICULTIES)
})

test('uses each artist once when asked to', () => {
  const picked = pickSongs(songs, {
    heardIds: new Set(),
    uniqueArtists: true,
    random: pickFirst,
  })

  expect(new Set(picked.map(({ artistId }) => artistId)).size).toBe(DIFFICULTIES.length)
})

test('allows an artist to repeat otherwise', () => {
  const picked = pickSongs(songs, {
    heardIds: new Set(),
    uniqueArtists: false,
    random: pickFirst,
  })

  expect(picked.every(({ artistId }) => artistId === 1)).toBe(true)
})

test('avoids songs that were already heard', () => {
  const picked = pickSongs(songs, {
    heardIds: new Set([1]),
    uniqueArtists: false,
    random: pickFirst,
  })

  expect(picked[0]?.id).toBe(2)
})

test('repeats songs once every song in a difficulty was heard', () => {
  const picked = pickSongs(songs, {
    heardIds: new Set([1, 2]),
    uniqueArtists: false,
    random: pickFirst,
  })

  expect(picked[0]?.id).toBe(1)
})
