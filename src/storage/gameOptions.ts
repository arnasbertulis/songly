import { DIFFICULTIES, type Difficulty } from '../game/song'
import { ALL_ARTISTS, ARTIST_RULES, type ArtistFilter } from '../songs/artistFilter'
import type { Mode } from '../songs/catalogues'

export const GAME_LENGTHS = ['five', 'endless'] as const

export type GameLength = (typeof GAME_LENGTHS)[number]

export type GameOptions = {
  length: GameLength
  endlessDifficulties: Difficulty[]
  artists: Record<Mode, ArtistFilter>
}

export const DEFAULT_GAME_OPTIONS: GameOptions = {
  length: 'five',
  endlessDifficulties: [...DIFFICULTIES],
  artists: { global: ALL_ARTISTS, lithuanian: ALL_ARTISTS },
}

export function isGameOptions(value: unknown): value is GameOptions {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const { length, endlessDifficulties, artists } = value as Partial<GameOptions>
  return (
    GAME_LENGTHS.includes(length as GameLength) &&
    isDifficulties(endlessDifficulties) &&
    isArtistFilter(artists?.global) &&
    isArtistFilter(artists?.lithuanian)
  )
}

export function isDifficulties(value: unknown): value is Difficulty[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((difficulty: Difficulty) => DIFFICULTIES.includes(difficulty))
  )
}

export function isArtistFilter(filter: ArtistFilter | undefined): boolean {
  return (
    filter !== undefined &&
    ARTIST_RULES.includes(filter.rule) &&
    Array.isArray(filter.names) &&
    filter.names.every((name) => typeof name === 'string')
  )
}
