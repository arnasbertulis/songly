export const FIRST_UNLOCK_SECONDS = 0.1
export const PREVIEW_SECONDS = 30
export const MAX_SONG_POINTS = 10_000
export const FULL_PREVIEW_POINTS = 3_000
export const WRONG_GUESS_PENALTY = 500
export const MIN_CORRECT_POINTS = 500

export function roundToHundredth(seconds: number): number {
  return Math.round(seconds * 100) / 100
}

function pointsForUnlockedTime(unlockedSeconds: number): number {
  const seconds = Math.min(Math.max(unlockedSeconds, FIRST_UNLOCK_SECONDS), PREVIEW_SECONDS)
  const progress =
    Math.log(seconds / FIRST_UNLOCK_SECONDS) / Math.log(PREVIEW_SECONDS / FIRST_UNLOCK_SECONDS)

  return Math.round(MAX_SONG_POINTS - (MAX_SONG_POINTS - FULL_PREVIEW_POINTS) * progress)
}

export function pointsForCorrectGuess(unlockedSeconds: number, wrongGuesses: number): number {
  const points = pointsForUnlockedTime(unlockedSeconds) - wrongGuesses * WRONG_GUESS_PENALTY

  return Math.max(points, MIN_CORRECT_POINTS)
}
