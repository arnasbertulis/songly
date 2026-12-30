export const DIFFICULTIES = ['easy', 'normal', 'hard', 'insane', 'impossible'] as const

export type Difficulty = (typeof DIFFICULTIES)[number]

export type Song = {
  id: number
  title: string
  artist: string
  artistId: number
  difficulty: Difficulty
}
