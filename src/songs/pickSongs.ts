import { DIFFICULTIES, type Difficulty, type Song } from '../game/song'
import { normalise } from './normalise'
import { isPerformedBy } from './performers'

export const SONGS_PER_GAME = DIFFICULTIES.length

type PickOptions = {
  playedSongs?: Song[]
  heardIds: ReadonlySet<number>
  uniqueArtists: boolean
  random?: () => number
}

export function pickGame(songs: Song[], options: PickOptions): Song[] {
  const picked = DIFFICULTIES.reduce<Song[]>((earlier, difficulty) => {
    const sameDifficulty = withDifficulty(songs, difficulty)
    const song = pickSong(sameDifficulty, earlier, options)

    return song ? [...earlier, song] : earlier
  }, [])

  return fillUp(picked, songs, options).toSorted(
    (first, second) =>
      DIFFICULTIES.indexOf(first.difficulty) - DIFFICULTIES.indexOf(second.difficulty),
  )
}

export function pickEndless(
  songs: Song[],
  difficulties: readonly Difficulty[],
  options: PickOptions,
): Song[] {
  const { playedSongs = [], random = Math.random } = options
  const available = difficulties.filter((difficulty) => withDifficulty(songs, difficulty).length > 0)
  const order = Array.from({ length: SONGS_PER_GAME }, () => shuffle(available, random)).flat()

  return order.slice(0, SONGS_PER_GAME).reduce<Song[]>((earlier, difficulty) => {
    const song = pickSong(withDifficulty(songs, difficulty), [...playedSongs, ...earlier], options)

    return song ? [...earlier, song] : earlier
  }, [])
}

function fillUp(picked: Song[], songs: Song[], options: PickOptions): Song[] {
  const unused = songs.filter((song) => !picked.includes(song))
  const song = picked.length < SONGS_PER_GAME ? pickSong(unused, picked, options) : undefined

  return song ? fillUp([...picked, song], songs, options) : picked
}

function pickSong(
  songs: Song[],
  earlier: Song[],
  { heardIds, uniqueArtists, random = Math.random }: PickOptions,
): Song | undefined {
  const earlierIds = new Set(earlier.map(({ id }) => id))
  const earlierArtists = new Set(earlier.flatMap(({ performers }) => performers.map(normalise)))
  const repetition = (song: Song) =>
    (earlierIds.has(song.id) ? 4 : 0) +
    (uniqueArtists && isPerformedBy(song, earlierArtists) ? 2 : 0) +
    (heardIds.has(song.id) ? 1 : 0)
  const repetitions = songs.map(repetition)
  const leastRepetition = Math.min(...repetitions)
  const choices = songs.filter((_, index) => repetitions[index] === leastRepetition)

  return choices[Math.floor(random() * choices.length)]
}

function withDifficulty(songs: Song[], wanted: Difficulty): Song[] {
  return songs.filter(({ difficulty }) => difficulty === wanted)
}

function shuffle<Item>(items: Item[], random: () => number): Item[] {
  return items
    .map((item) => ({ item, order: random() }))
    .toSorted((first, second) => first.order - second.order)
    .map(({ item }) => item)
}
