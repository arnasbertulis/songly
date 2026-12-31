import { expect, test } from 'vitest'
import { levelNearPlayhead } from './spectrum'

test('bass moves the bars at the playhead and treble the ones further away', () => {
  const bass = new Uint8Array(512).fill(255, 0, 4)
  const treble = new Uint8Array(512).fill(255, 100)

  expect(levelNearPlayhead(bass, 0)).toBe(1)
  expect(levelNearPlayhead(bass, 0.3)).toBe(0)
  expect(levelNearPlayhead(treble, 0)).toBe(0)
  expect(levelNearPlayhead(treble, 0.9)).toBe(1)
})
