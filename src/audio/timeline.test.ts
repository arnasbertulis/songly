import { expect, test } from 'vitest'
import { positionOf, secondsAt } from './timeline'

test('gives the first seconds more room than the last ones', () => {
  expect(positionOf(0)).toBe(0)
  expect(positionOf(7.5)).toBe(0.5)
  expect(positionOf(30)).toBe(1)
})

test.each([0.1, 0.13, 0.5, 1, 7.36, 30])('finds %d seconds again from its position', (seconds) => {
  expect(secondsAt(positionOf(seconds))).toBe(seconds)
})

test('stays between the first unlock and the end of the preview', () => {
  expect(secondsAt(-1)).toBe(0.1)
  expect(secondsAt(2)).toBe(30)
})
