import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { StoredSong } from '../../src/game/song.ts'

export async function saveSongs(file: string, songs: StoredSong[]) {
  const lines = songs.map((song) => `  ${JSON.stringify(song)}`)

  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, `[\n${lines.join(',\n')}\n]\n`)
  console.log(`Saved ${songs.length} songs to ${file}`)
}
