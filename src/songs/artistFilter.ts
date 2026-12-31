import type { Song } from '../game/song'
import { normalise } from './normalise'
import { isPerformedBy } from './performers'

export const ARTIST_RULES = ['all', 'only', 'except'] as const

export type ArtistRule = (typeof ARTIST_RULES)[number]

export type ArtistFilter = {
  rule: ArtistRule
  names: string[]
}

export const ALL_ARTISTS: ArtistFilter = { rule: 'all', names: [] }

export function isFiltering({ rule, names }: ArtistFilter): boolean {
  return rule !== 'all' && names.length > 0
}

export function filterByArtist(songs: Song[], filter: ArtistFilter): Song[] {
  if (!isFiltering(filter)) {
    return songs
  }

  const artistKeys = new Set(filter.names.map(normalise))

  return songs.filter((song) => isPerformedBy(song, artistKeys) === (filter.rule === 'only'))
}
