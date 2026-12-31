import type { Song } from '../game/song'
import { fetchPreviews, type Preview } from './previews'

const MAX_ATTEMPTS = 3

export class NoMatchingSongsError extends Error {}

export type PreparedSongs = {
  songs: Song[]
  previews: Map<number, Preview>
}

export async function prepareSongs(
  catalogue: Song[],
  pick: (available: Song[]) => Song[],
): Promise<PreparedSongs> {
  let available = catalogue

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const songs = pick(available)

    if (songs.length === 0) {
      throw new NoMatchingSongsError('No songs match the chosen options')
    }

    const previews = await fetchPreviews(songs)
    const missingIds = new Set(songs.map(({ id }) => id).filter((id) => !previews.has(id)))

    if (missingIds.size === 0) {
      return { songs, previews }
    }

    available = available.filter(({ id }) => !missingIds.has(id))
  }

  throw new Error('Could not find a preview for every song')
}
