export const FULL_VOLUME = 1

export function isVolume(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= FULL_VOLUME
}
