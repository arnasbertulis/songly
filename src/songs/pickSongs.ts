import { DIFFICULTIES, type Song } from '../game/song'

type PickOptions = {
  heardIds: ReadonlySet<number>
  uniqueArtists: boolean
  random?: () => number
}

export function pickSongs(
  songs: Song[],
  { heardIds, uniqueArtists, random = Math.random }: PickOptions,
): Song[] {
  return DIFFICULTIES.reduce<Song[]>((picked, difficulty) => {
    const usedArtistIds = new Set(picked.map(({ artistId }) => artistId))
    const allowed = songs.filter(
      (song) =>
        song.difficulty === difficulty && !(uniqueArtists && usedArtistIds.has(song.artistId)),
    )
    const unheard = allowed.filter(({ id }) => !heardIds.has(id))
    const choices = unheard.length > 0 ? unheard : allowed
    const song = choices[Math.floor(random() * choices.length)]

    if (!song) {
      throw new Error(`There are no ${difficulty} songs to pick from`)
    }

    return [...picked, song]
  }, [])
}
