export const DIFFICULTIES = ['easy', 'normal', 'hard', 'insane', 'impossible'] as const

export type Difficulty = (typeof DIFFICULTIES)[number]

export type Country = 'us' | 'gb' | 'lt'

export type Song = {
  id: number
  title: string
  artist: string
  artistId: number
  country: Country
  difficulty: Difficulty
}
