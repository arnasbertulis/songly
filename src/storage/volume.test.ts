import { expect, test } from 'vitest'
import { isVolume } from './volume'

test.each([0, 0.35, 1])('accepts %s', (volume) => {
  expect(isVolume(volume)).toBe(true)
})

test.each([-0.1, 1.1, NaN, '0.5', null])('rejects %s', (volume) => {
  expect(isVolume(volume)).toBe(false)
})
