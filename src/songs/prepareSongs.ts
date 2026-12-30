import type { Song } from '../game/song'
import { pickSongs } from './pickSongs'
import { fetchPreviews, type Preview } from './previews'

const MAX_ATTEMPTS = 3

export type PreparedSongs = {
  songs: Song[]
  previews: Map<number, Preview>
}

type PrepareOptions = {
  heardIds: ReadonlySet<number>
  uniqueArtists: boolean
}

export async function prepareSongs(
  catalogue: Song[],
  options: PrepareOptions,
): Promise<PreparedSongs> {
  let available = catalogue

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const songs = pickSongs(available, options)
    const previews = await fetchPreviews(songs)
    const missingIds = new Set(songs.map(({ id }) => id).filter((id) => !previews.has(id)))

    if (missingIds.size === 0) {
      return { songs, previews }
    }

    available = available.filter(({ id }) => !missingIds.has(id))
  }

  throw new Error('Could not find a preview for every song')
}
