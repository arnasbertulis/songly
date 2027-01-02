import { expect, test } from 'vitest'
import { findStart } from './silence'

const SAMPLE_RATE = 100

function samples(...parts: [seconds: number, level: number][]): Float32Array {
  return Float32Array.from(
    parts.flatMap(([seconds, level]) => Array<number>(seconds * SAMPLE_RATE).fill(level)),
  )
}

test('starts at the first audible sample, also when it is negative', () => {
  expect(findStart([samples([1, 0.0005], [1, -0.3])], SAMPLE_RATE)).toBe(100)
})

test('keeps a quiet but audible beginning', () => {
  expect(findStart([samples([1, 0.02], [1, 0.8])], SAMPLE_RATE)).toBe(0)
})

test('starts as soon as one channel can be heard', () => {
  const left = samples([2, 0], [1, 0.5])
  const right = samples([1, 0], [2, 0.5])

  expect(findStart([left, right], SAMPLE_RATE)).toBe(100)
})

test('never skips more than three seconds', () => {
  expect(findStart([samples([8, 0], [1, 0.5])], SAMPLE_RATE)).toBe(300)
})

test('leaves a silent file alone', () => {
  expect(findStart([samples([5, 0])], SAMPLE_RATE)).toBe(0)
})
