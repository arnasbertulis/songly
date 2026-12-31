import { expect, test } from 'vitest'
import { streamsOf } from './streams.ts'

const artistSongs = [
  { title: 'Torn', streams: 900 },
  { title: 'Torn - 2015 Remaster', streams: 20 },
  { title: 'Torn - Live', streams: 5 },
]

test('uses the count of the most streamed matching version', () => {
  expect(streamsOf({ artist: 'Natalie Imbruglia', title: 'Torn' }, artistSongs)).toBe(900)
})

test('leaves out the count when the song is not on the artist page', () => {
  expect(streamsOf({ artist: 'Natalie Imbruglia', title: 'Shiver' }, artistSongs)).toBeUndefined()
})

test('leaves out a count that is lower than the song earned on the chart', () => {
  const song = { artist: 'Natalie Imbruglia', title: 'Torn', chartStreams: 1_000 }

  expect(streamsOf(song, artistSongs)).toBeUndefined()
})
