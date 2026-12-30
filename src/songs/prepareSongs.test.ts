import { afterEach, expect, test, vi } from 'vitest'
import { DIFFICULTIES, type Song } from '../game/song'
import { prepareSongs } from './prepareSongs'

const catalogue: Song[] = DIFFICULTIES.flatMap((difficulty, index) =>
  [index + 1, index + 11].map((id) => ({
    id,
    title: `Song ${id}`,
    artist: `Artist ${id}`,
    artistId: id,
    country: id > 10 ? 'gb' : 'us',
    difficulty,
  })),
)
const options = { heardIds: new Set([11, 12, 13, 14, 15]), uniqueArtists: true }

function answerLookups(hasPreview: (id: number) => boolean) {
  const fetchFake = vi.fn((url: string) => {
    const ids = new URL(url).searchParams.get('id')?.split(',').map(Number) ?? []
    const results = ids.map((trackId) => ({
      trackId,
      previewUrl: hasPreview(trackId) ? `audio-${trackId}` : undefined,
      artworkUrl100: 'cover/100x100bb.jpg',
      trackViewUrl: 'store',
    }))
    return Promise.resolve(Response.json({ results }))
  })
  vi.stubGlobal('fetch', fetchFake)
  return fetchFake
}

afterEach(() => vi.unstubAllGlobals())

test('looks up all five songs in one request per country', async () => {
  const fetchFake = answerLookups(() => true)
  const { songs, previews } = await prepareSongs(catalogue, options)

  expect(songs.map(({ id }) => id)).toEqual([1, 2, 3, 4, 5])
  expect(previews.get(1)).toEqual({
    audioUrl: 'audio-1',
    coverUrl: 'cover/400x400bb.jpg',
    storeUrl: 'store',
  })
  expect(fetchFake).toHaveBeenCalledTimes(1)
})

test('replaces a song that lost its preview with one of the same difficulty', async () => {
  answerLookups((id) => id !== 3)
  const { songs } = await prepareSongs(catalogue, options)

  expect(songs.map(({ id }) => id)).toEqual([1, 2, 13, 4, 5])
})

test('gives up when no previews can be found', async () => {
  answerLookups(() => false)

  await expect(prepareSongs(catalogue, options)).rejects.toThrow()
})
