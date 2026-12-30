import { expect, test } from 'vitest'
import { measureWaveform } from './waveform'

test('draws loud parts taller than quiet parts', () => {
  const samples = new Float32Array(3000).fill(0.1)
  samples.fill(0.8, 750)
  const [quiet, loud] = measureWaveform(samples, 100, 2)

  expect(loud).toBe(1)
  expect(quiet).toBeLessThan(0.3)
})

test('draws silence and missing audio as flat bars', () => {
  expect(measureWaveform(new Float32Array(3000), 100, 3)).toEqual([0, 0, 0])
  expect(measureWaveform(new Float32Array(0), 100, 3)).toEqual([0, 0, 0])
})
