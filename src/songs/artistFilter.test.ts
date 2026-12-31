import { expect, test } from 'vitest'
import { createTestSong } from '../testSong'
import { filterByArtist, type ArtistRule } from './artistFilter'

const songs = [
  createTestSong({ id: 1, performers: ['Foje'] }),
  createTestSong({ id: 2, performers: ['Jazzu', 'Foje'] }),
  createTestSong({ id: 3, performers: ['Jazzu'] }),
]

function idsFor(rule: ArtistRule, names: string[]) {
  return filterByArtist(songs, { rule, names }).map(({ id }) => id)
}

test('keeps only the chosen artists, including their duets', () => {
  expect(idsFor('only', ['Foje'])).toEqual([1, 2])
})

test('leaves out the chosen artists, including their duets', () => {
  expect(idsFor('except', ['Foje'])).toEqual([3])
})

test('keeps every song until an artist is chosen', () => {
  expect(idsFor('only', [])).toEqual([1, 2, 3])
  expect(idsFor('all', ['Foje'])).toEqual([1, 2, 3])
})
