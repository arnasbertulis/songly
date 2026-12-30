import { FIRST_UNLOCK_SECONDS, PREVIEW_SECONDS, roundToTenth } from '../game/scoring'

export const TIMESTAMPS = [1, 5, 10, 20, 30]

export function positionOf(seconds: number): number {
  return Math.sqrt(clamp(seconds, 0, PREVIEW_SECONDS) / PREVIEW_SECONDS)
}

export function secondsAt(position: number): number {
  const seconds = clamp(position, 0, 1) ** 2 * PREVIEW_SECONDS

  return clamp(roundToTenth(seconds), FIRST_UNLOCK_SECONDS, PREVIEW_SECONDS)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
