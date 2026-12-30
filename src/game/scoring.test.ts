import { expect, test } from 'vitest'
import { pointsForCorrectGuess } from './scoring'

test.each([
  [0.1, 10_000],
  [0.2, 9_149],
  [0.5, 8_025],
  [0.7, 7_612],
  [1, 7_174],
  [5, 5_199],
  [15, 3_851],
  [30, 3_000],
])('unlocking %d seconds is worth %d points', (seconds, points) => {
  expect(pointsForCorrectGuess(seconds, 0)).toBe(points)
})

test('each wrong guess costs 500 points', () => {
  expect(pointsForCorrectGuess(0.1, 1)).toBe(9_500)
  expect(pointsForCorrectGuess(0.1, 3)).toBe(8_500)
})

test('a correct guess is always worth at least 500 points', () => {
  expect(pointsForCorrectGuess(30, 5)).toBe(500)
  expect(pointsForCorrectGuess(30, 100)).toBe(500)
})
