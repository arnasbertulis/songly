import type { Country } from '../../src/game/song.ts'
import { normalise } from '../../src/songs/normalise.ts'
import { fetchTopSongs, searchByArtist, searchByTitle } from './apple.ts'
import { findMatch, type AppleSong, type ChartSong } from './matching.ts'

export async function findSong(song: ChartSong, country: Country): Promise<AppleSong | undefined> {
  const songsByArtist = await searchByArtist(song.artist, country)
  const artistId = songsByArtist.find(
    ({ artistName }) => normalise(artistName) === normalise(song.artist),
  )?.artistId

  return (
    findMatch(song, songsByArtist) ??
    findMatch(song, artistId ? await fetchTopSongs(artistId, country) : []) ??
    findMatch(song, await searchByTitle(song.artist, song.title, country))
  )
}
