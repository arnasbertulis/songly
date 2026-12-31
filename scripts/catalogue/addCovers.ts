import type { StoredSong } from '../../src/game/song.ts'
import { coverPath } from '../../src/songs/covers.ts'
import { fetchSongsById } from './apple.ts'
import type { SongDraft } from './createSong.ts'

const SONGS_PER_REQUEST = 200

export async function addCovers(drafts: SongDraft[]): Promise<StoredSong[]> {
  const covers = new Map<number, string>()

  for (const country of new Set(drafts.map((draft) => draft.country))) {
    const ids = drafts.filter((draft) => draft.country === country).map(({ id }) => id)

    for (let start = 0; start < ids.length; start += SONGS_PER_REQUEST) {
      const songs = await fetchSongsById(ids.slice(start, start + SONGS_PER_REQUEST), country)
      songs.forEach(({ trackId, artworkUrl100 }) => {
        if (artworkUrl100) {
          covers.set(trackId, coverPath(artworkUrl100))
        }
      })
    }
  }

  return drafts.flatMap((draft) => {
    const cover = covers.get(draft.id)
    return cover ? [{ ...draft, cover }] : []
  })
}
