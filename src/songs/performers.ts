import type { Song, StoredSong } from '../game/song'
import { normalise } from './normalise'

const SEPARATOR = / ?, | & | featuring | feat\. | ir | x | X (?!&)/g
const FEATURED = /[([](?:feat\.?|ft\.?|with) ([^)\]]+)[)\]]/gi
const PAIRINGS_OF_A_KNOWN_ARTIST = 3

export type Artist = {
  name: string
  songCount: number
}

export function addPerformers(songs: StoredSong[]): Song[] {
  const knownArtists = findKnownArtists([...new Set(songs.map(({ artist }) => artist))])

  return songs.map((song) => ({
    ...song,
    performers: [
      ...splitCredit(song.artist, knownArtists),
      ...featuredCredits(song.title).flatMap((credit) => splitCredit(credit, knownArtists)),
    ],
  }))
}

export function listArtists(songs: Song[]): Artist[] {
  const artists = new Map<string, Artist>()

  for (const { performers } of songs) {
    for (const [key, name] of new Map(performers.map((name) => [normalise(name), name]))) {
      const artist = artists.get(key) ?? { name, songCount: 0 }
      artists.set(key, { ...artist, songCount: artist.songCount + 1 })
    }
  }

  return [...artists.values()]
}

export function isPerformedBy({ performers }: Song, artistKeys: ReadonlySet<string>): boolean {
  return performers.some((name) => artistKeys.has(normalise(name)))
}

export function withoutFeaturedArtists(title: string): string {
  return title.replace(FEATURED, '')
}

function findKnownArtists(credits: string[]): Set<string> {
  const pairings = new Map<string, number>()
  const soloArtists = new Set(
    credits.filter((credit) => namesIn(credit).length === 1).map(normalise),
  )

  for (const name of credits.flatMap(namesIn).map(normalise)) {
    pairings.set(name, (pairings.get(name) ?? 0) + 1)
  }

  const isKnown = (name: string) =>
    soloArtists.has(name) || (pairings.get(name) ?? 0) >= PAIRINGS_OF_A_KNOWN_ARTIST
  const knownNames = [...pairings.keys()].filter(isKnown)
  const groups = credits.filter((credit) => !namesIn(credit).map(normalise).some(isKnown))

  return new Set([...knownNames, ...groups.map(normalise)])
}

function splitCredit(credit: string, knownArtists: ReadonlySet<string>): string[] {
  const separators = [...credit.matchAll(SEPARATOR)]
  const first = separators[0]

  if (!first || knownArtists.has(normalise(credit))) {
    return [credit]
  }

  const end =
    separators.findLast(({ index }) => knownArtists.has(normalise(credit.slice(0, index)))) ?? first

  return [
    credit.slice(0, end.index),
    ...splitCredit(credit.slice(end.index + end[0].length), knownArtists),
  ]
}

function namesIn(credit: string): string[] {
  return credit.split(SEPARATOR)
}

function featuredCredits(title: string): string[] {
  return [...title.matchAll(FEATURED)].flatMap(([, credit]) => credit ?? [])
}
