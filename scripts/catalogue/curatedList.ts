import { DIFFICULTIES, type Difficulty } from '../../src/game/song.ts'
import type { ChartSong } from './matching.ts'

export type CuratedSong = ChartSong & { difficulty: Difficulty }

export function parseCuratedList(text: string): CuratedSong[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map(parseLine)
}

function parseLine(line: string): CuratedSong {
  const [difficultyName, artist, title] = line.split('|').map((part) => part.trim())
  const difficulty = DIFFICULTIES.find((name) => name === difficultyName)

  if (!difficulty || !artist || !title) {
    throw new Error(`Expected "difficulty | artist | title" but found "${line}"`)
  }

  return { difficulty, artist, title }
}
