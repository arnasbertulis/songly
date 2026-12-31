import { timeAt } from './timeline'

const QUIET_BOOST = 0.7

export function measureWaveform(
  samples: Float32Array,
  sampleRate: number,
  barCount: number,
): number[] {
  const loudness = Array.from({ length: barCount }, (_, bar) => {
    const start = timeAt(bar / barCount) * sampleRate
    const end = timeAt((bar + 1) / barCount) * sampleRate
    return averageLoudness(samples.subarray(Math.floor(start), Math.ceil(end)))
  })
  const loudest = Math.max(...loudness)

  return loudness.map((value) => (loudest === 0 ? 0 : (value / loudest) ** QUIET_BOOST))
}

function averageLoudness(samples: Float32Array): number {
  const sumOfSquares = samples.reduce((sum, sample) => sum + sample * sample, 0)

  return samples.length === 0 ? 0 : Math.sqrt(sumOfSquares / samples.length)
}
