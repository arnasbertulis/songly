import type { Song } from '../game/song'
import { normalise } from './normalise'
import { withoutFeaturedArtists } from './performers'

export type SearchableSong = {
  song: Song
  title: string
  text: string
}

export function makeSearchable(songs: Song[]): SearchableSong[] {
  return songs.map((song) => ({
    song,
    title: normalise(withoutFeaturedArtists(song.title)),
    text: ` ${normalise(`${song.title} ${song.artist}`)}`,
  }))
}

export function searchSongs(songs: SearchableSong[], query: string): Song[] {
  const wanted = normalise(query)

  if (wanted === '') {
    return []
  }

  const words = wanted.split(' ')
  const matches = songs.filter(({ text }) => words.every((word) => text.includes(` ${word}`)))
  const exact = matches.filter(({ title }) => title === wanted)
  const others = matches.filter(({ title }) => title !== wanted)
  const startsWithQuery = ({ text }: SearchableSong) => text.startsWith(` ${wanted}`)

  return [
    ...exact,
    ...others.filter(startsWithQuery),
    ...others.filter((song) => !startsWithQuery(song)),
  ].map(({ song }) => song)
}
