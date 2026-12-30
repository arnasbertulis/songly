import type { Song } from '../game/song'

export function addHeardSong(heardIds: number[], song: Song, catalogue: Song[]): number[] {
  const heard = new Set([...heardIds, song.id])
  const sameDifficulty = catalogue.filter(({ difficulty }) => difficulty === song.difficulty)
  const allHeard = sameDifficulty.every(({ id }) => heard.has(id))

  if (allHeard) {
    sameDifficulty.forEach(({ id }) => heard.delete(id))
    heard.add(song.id)
  }

  return [...heard]
}
