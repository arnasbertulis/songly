import type { Country, Difficulty, Song } from '../../src/game/song.ts'
import { normalise } from '../../src/songs/normalise.ts'
import { removeRemasterLabel, type AppleSong, type ChartSong } from './matching.ts'

export function createSong(match: AppleSong, country: Country, difficulty: Difficulty): Song {
  return {
    id: match.trackId,
    title: removeRemasterLabel(match.trackName),
    artist: match.artistName,
    artistId: match.artistId,
    country,
    difficulty,
  }
}

export function withCuratedSpelling(song: Song, curated: ChartSong): Song {
  return {
    ...song,
    title: preferSpelling(curated.title, song.title),
    artist: preferSpelling(curated.artist, song.artist),
  }
}

function preferSpelling(preferred: string, original: string): string {
  return normalise(preferred) === normalise(original) ? preferred : original
}
