import { expect, test } from 'vitest'
import type { Song } from '../game/song'
import { makeSearchable, searchSongs } from './search'

function song(id: number, title: string, artist: string): Song {
  return { id, title, artist, artistId: id, country: 'us', difficulty: 'easy' }
}

const songs = makeSearchable([
  song(1, 'Blinding Lights', 'The Weeknd'),
  song(2, 'Starboy', 'The Weeknd'),
  song(3, 'Šokam lėtai', 'Jessica Shy'),
  song(4, "Don't Stop Me Now", 'Queen'),
])

function search(query: string) {
  return searchSongs(songs, query).map(({ id }) => id)
}

test('lists every song by an artist, most popular first', () => {
  expect(search('weeknd')).toEqual([1, 2])
})

test('combines words from the title and the artist', () => {
  expect(search('week star')).toEqual([2])
})

test('ignores accents and apostrophes', () => {
  expect(search('sokam let')).toEqual([3])
  expect(search('dont stop')).toEqual([4])
})

test('only matches the start of words', () => {
  expect(search('eeknd')).toEqual([])
})

test('shows nothing for an empty search', () => {
  expect(search('  ')).toEqual([])
})
