export const DIFFICULTIES = ['easy', 'normal', 'hard', 'insane', 'impossible'] as const

export type Difficulty = (typeof DIFFICULTIES)[number]

export type Country = 'us' | 'gb' | 'lt'

export type StoredSong = {
  id: number
  title: string
  artist: string
  artistId: number
  country: Country
  difficulty: Difficulty
  cover: string
  streams?: number
}

export type Song = StoredSong & {
  performers: string[]
}
