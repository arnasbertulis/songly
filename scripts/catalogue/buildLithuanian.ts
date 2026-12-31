import { readFile } from 'node:fs/promises'
import { addCovers } from './addCovers.ts'
import { createSong, withCuratedSpelling, type SongDraft } from './createSong.ts'
import { parseCuratedList } from './curatedList.ts'
import { findSong } from './findSong.ts'
import { saveSongs } from './saveSongs.ts'

const curatedSongs = parseCuratedList(await readFile('scripts/catalogue/lithuanian.txt', 'utf8'))
const songs = new Map<number, SongDraft>()

for (const song of curatedSongs) {
  const match = await findSong(song, 'lt')

  if (match && !songs.has(match.trackId)) {
    songs.set(match.trackId, withCuratedSpelling(createSong(match, 'lt', song.difficulty), song))
  } else {
    console.warn(`No match for ${song.artist} - ${song.title}`)
  }
}

await saveSongs('src/songs/lithuanian.json', await addCovers([...songs.values()]))
