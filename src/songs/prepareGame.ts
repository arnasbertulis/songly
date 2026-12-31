import type { Difficulty, Song } from '../game/song'
import { filterByArtist, type ArtistFilter } from './artistFilter'
import { loadCatalogue, type Mode } from './catalogues'
import { pickEndless, pickGame } from './pickSongs'
import { prepareSongs, type PreparedSongs } from './prepareSongs'

export type GameRequest = {
  mode: Mode
  isEndless: boolean
  endlessDifficulties: Difficulty[]
  artists: ArtistFilter
  uniqueArtists: boolean
  heardIds: number[]
}

export type PreparedGame = PreparedSongs & { catalogue: Song[] }

export async function prepareGame(
  request: GameRequest,
  playedSongs: Song[] = [],
): Promise<PreparedGame> {
  const { mode, isEndless, endlessDifficulties, artists, uniqueArtists } = request
  const catalogue = await loadCatalogue(mode)
  const options = { playedSongs, uniqueArtists, heardIds: new Set(request.heardIds) }
  const prepared = await prepareSongs(filterByArtist(catalogue, artists), (available) =>
    isEndless
      ? pickEndless(available, endlessDifficulties, options)
      : pickGame(available, options),
  )

  return { catalogue, ...prepared }
}
