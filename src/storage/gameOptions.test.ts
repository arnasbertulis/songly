import { expect, test } from 'vitest'
import { DEFAULT_GAME_OPTIONS, isGameOptions } from './gameOptions'

test('accepts saved options and rejects broken ones', () => {
  expect(isGameOptions(DEFAULT_GAME_OPTIONS)).toBe(true)
  expect(isGameOptions({ ...DEFAULT_GAME_OPTIONS, endlessDifficulties: [] })).toBe(false)
  expect(isGameOptions({ ...DEFAULT_GAME_OPTIONS, endlessDifficulties: ['easier'] })).toBe(false)
  expect(isGameOptions({ ...DEFAULT_GAME_OPTIONS, artists: {} })).toBe(false)
  expect(isGameOptions(null)).toBe(false)
})
