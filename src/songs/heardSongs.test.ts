import { expect, test } from 'vitest'
import type { Song } from '../game/song'
import { addHeardSong } from './heardSongs'

const song = (id: number, difficulty: Song['difficulty']): Song => ({
  id,
  title: `Song ${id}`,
  artist: `Artist ${id}`,
  artistId: id,
  country: 'us',
  difficulty,
})
const first = song(1, 'easy')
const second = song(2, 'easy')
const other = song(3, 'hard')
const catalogue = [first, second, other, song(4, 'hard')]

test('remembers each heard song once', () => {
  expect(addHeardSong([3], first, catalogue)).toEqual([3, 1])
  expect(addHeardSong([3], other, catalogue)).toEqual([3])
})

test('starts a difficulty over once all its songs were heard', () => {
  expect(addHeardSong([1, 3], second, catalogue)).toEqual([3, 2])
})
