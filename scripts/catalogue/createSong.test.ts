import { expect, test } from 'vitest'
import { createSong, withCuratedSpelling } from './createSong.ts'

const appleSong = {
  trackId: 1,
  trackName: 'Skrendu (feat. Soliaris)',
  artistId: 2,
  artistName: 'Dzordana Butkute',
}

test('restores accents but keeps extra details from Apple', () => {
  const song = createSong(appleSong, 'lt', 'easy')
  const corrected = withCuratedSpelling(song, { artist: 'Džordana Butkutė', title: 'Skrendu' })

  expect(corrected.artist).toBe('Džordana Butkutė')
  expect(corrected.title).toBe('Skrendu (feat. Soliaris)')
})
