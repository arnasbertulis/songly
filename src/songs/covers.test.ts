import { expect, test } from 'vitest'
import { createTestSong } from '../testSong'
import { coverPath, coverUrl } from './covers'

const ARTWORK = 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/79/cover.jpg/100x100bb.jpg'

test('keeps only the part of the address that differs between covers', () => {
  expect(coverPath(ARTWORK)).toBe('Music124/v4/79/cover.jpg')
})

test('asks for a cover in the size it is shown', () => {
  const song = createTestSong({ cover: coverPath(ARTWORK) })

  expect(coverUrl(song, 100, 'is1-ssl')).toBe(ARTWORK)
  expect(coverUrl(song, 600, 'is1-ssl')).toBe(ARTWORK.replace('100x100', '600x600'))
})
