import type { Song } from '../game/song'
import { normalise } from './normalise'

export type SearchableSong = {
  song: Song
  text: string
}

export function makeSearchable(songs: Song[]): SearchableSong[] {
  return songs.map((song) => ({ song, text: ` ${normalise(`${song.title} ${song.artist}`)}` }))
}

export function searchSongs(songs: SearchableSong[], query: string): Song[] {
  const words = normalise(query).split(' ').filter(Boolean)

  return words.length === 0
    ? []
    : songs
        .filter(({ text }) => words.every((word) => text.includes(` ${word}`)))
        .map(({ song }) => song)
}
