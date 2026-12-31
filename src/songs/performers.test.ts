import { expect, test } from 'vitest'
import { createTestSong } from '../testSong'
import { addPerformers, isPerformedBy, listArtists } from './performers'

function performersOf(artist: string, otherArtists: string[] = [], title = 'Song') {
  const songs = [artist, ...otherArtists].map((name) => createTestSong({ artist: name, title }))

  return addPerformers(songs)[0]?.performers
}

test('separates artists who also sing alone', () => {
  expect(performersOf('Mantas Jankavičius & Karina Krysko', ['Karina Krysko'])).toEqual([
    'Mantas Jankavičius',
    'Karina Krysko',
  ])
  expect(performersOf('Lil Nas X & Jack Harlow', ['Lil Nas X'])).toEqual([
    'Lil Nas X',
    'Jack Harlow',
  ])
})

test('keeps band names together', () => {
  expect(performersOf('Earth, Wind & Fire')).toEqual(['Earth, Wind & Fire'])
  expect(performersOf('Tyler, The Creator & Kali Uchis', ['Tyler, The Creator', 'Kali Uchis'])).toEqual(
    ['Tyler, The Creator', 'Kali Uchis'],
  )
})

test('includes artists named in the title', () => {
  expect(performersOf('Meghan Trainor', [], 'Song (feat. John Legend) [Radio Edit]')).toEqual([
    'Meghan Trainor',
    'John Legend',
  ])
})

test('counts the songs of each artist, whatever the spelling', () => {
  const songs = [['Aistė'], ['Aiste', 'Foje'], ['Foje', 'Foje']].map((performers) =>
    createTestSong({ performers }),
  )

  expect(listArtists(songs)).toEqual([
    { name: 'Aistė', songCount: 2 },
    { name: 'Foje', songCount: 2 },
  ])
  expect(songs.map((song) => isPerformedBy(song, new Set(['aiste'])))).toEqual([true, true, false])
})
