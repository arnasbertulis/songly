const HIGHEST_BIN = 180
const REACH = 0.3
const LOUDEST_BIN_VALUE = 255

export function levelNearPlayhead(spectrum: Uint8Array, distance: number): number {
  const bin = Math.round(HIGHEST_BIN ** Math.min(distance / REACH, 1))

  return (spectrum[bin] ?? 0) / LOUDEST_BIN_VALUE
}
