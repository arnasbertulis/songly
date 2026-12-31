import type { Mode } from '../songs/catalogues'

export type HighScores = Record<Mode, number>
export type HeardSongs = Record<Mode, number[]>

export const NO_HIGH_SCORES: HighScores = { global: 0, lithuanian: 0 }
export const NO_HEARD_SONGS: HeardSongs = { global: [], lithuanian: [] }

export function isHighScores(value: unknown): value is HighScores {
  return hasBothModes(value, (score) => typeof score === 'number')
}

export function isHeardSongs(value: unknown): value is HeardSongs {
  return hasBothModes(value, (ids) => Array.isArray(ids))
}

function hasBothModes(value: unknown, isValid: (entry: unknown) => boolean): boolean {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const { global, lithuanian } = value as Record<Mode, unknown>
  return isValid(global) && isValid(lithuanian)
}
