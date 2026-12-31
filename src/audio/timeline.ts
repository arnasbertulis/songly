import { FIRST_UNLOCK_SECONDS, PREVIEW_SECONDS, roundToHundredth } from '../game/scoring'

export const TIME_MARKS = [0.5, 1, 3, 5, 10, 20, 30]

export function positionOf(seconds: number): number {
  return Math.sqrt(clamp(seconds, 0, PREVIEW_SECONDS) / PREVIEW_SECONDS)
}

export function timeAt(position: number): number {
  return clamp(position, 0, 1) ** 2 * PREVIEW_SECONDS
}

export function secondsAt(position: number): number {
  return clamp(roundToHundredth(timeAt(position)), FIRST_UNLOCK_SECONDS, PREVIEW_SECONDS)
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
