import { expect, test } from 'vitest'
import { createTestSong } from '../testSong'
import { makeSearchable, searchSongs } from './search'

function song(id: number, title: string, artist: string) {
  return createTestSong({ id, title, artist })
}

const songs = makeSearchable([
  song(1, 'Blinding Lights', 'The Weeknd'),
  song(2, 'Starboy', 'The Weeknd'),
  song(3, 'Šokam lėtai', 'Jessica Shy'),
  song(4, "Don't Stop Me Now", 'Queen'),
  song(5, 'Lucid Dreams', 'Juice WRLD'),
  song(6, 'Dreams and Nightmares', 'Meek Mill'),
  song(7, 'Dreams (feat. Lola)', 'Fleetwood Mac'),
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

test('lists exact titles first, then titles that start with the search', () => {
  expect(search('dreams')).toEqual([7, 6, 5])
  expect(search('Dreams!')).toEqual([7, 6, 5])
  expect(search('dreams fleetwood')).toEqual([7])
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
