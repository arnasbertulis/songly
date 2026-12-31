import {
  FIRST_UNLOCK_SECONDS,
  PREVIEW_SECONDS,
  pointsForCorrectGuess,
  roundToHundredth,
} from './scoring'
import type { Song } from './song'

export type RoundOutcome = 'playing' | 'guessed' | 'skipped'

export type Round = {
  song: Song
  unlockedSeconds: number
  wrongGuessIds: number[]
  outcome: RoundOutcome
  points: number
}

export type GameStatus = 'playing' | 'reviewing' | 'finished' | 'lost'

export type GameRules = {
  suddenDeath: boolean
  isEndless: boolean
}

export type Game = GameRules & {
  status: GameStatus
  rounds: Round[]
  roundIndex: number
}

export type GameAction =
  | { type: 'unlock'; seconds: number }
  | { type: 'guess'; songId: number }
  | { type: 'skip' }
  | { type: 'visit'; roundIndex: number }
  | { type: 'continue' }
  | { type: 'extend'; songs: Song[] }
  | { type: 'finish' }

export function startGame(songs: Song[], rules: GameRules): Game {
  if (songs.length === 0) {
    throw new Error('A game needs at least one song')
  }

  return {
    ...rules,
    status: 'playing',
    roundIndex: 0,
    rounds: songs.map(createRound),
  }
}

function createRound(song: Song): Round {
  return {
    song,
    unlockedSeconds: FIRST_UNLOCK_SECONDS,
    wrongGuessIds: [],
    outcome: 'playing',
    points: 0,
  }
}

export function currentRound(game: Game): Round {
  const round = game.rounds[game.roundIndex]

  if (!round) {
    throw new Error(`Round ${game.roundIndex} does not exist`)
  }

  return round
}

export function nextRoundIndex({ rounds, roundIndex }: Game): number | undefined {
  const laterRounds = [...rounds.keys()].slice(roundIndex + 1)
  const earlierRounds = [...rounds.keys()].slice(0, roundIndex)

  return [...laterRounds, ...earlierRounds].find((index) => rounds[index]?.outcome === 'playing')
}

export function finishedRounds({ rounds }: Game): Round[] {
  return rounds.filter(({ outcome }) => outcome !== 'playing')
}

export function isOver(game: Game): boolean {
  return (
    ['finished', 'lost'].includes(game.status) ||
    (game.status === 'reviewing' && !game.isEndless && nextRoundIndex(game) === undefined)
  )
}

export function totalPoints(game: Game): number {
  return game.rounds.reduce((total, round) => total + round.points, 0)
}

export function updateGame(game: Game, action: GameAction): Game {
  switch (action.type) {
    case 'continue':
      return game.status === 'reviewing' ? moveToNextRound(game) : game
    case 'extend':
      return { ...game, rounds: [...game.rounds, ...action.songs.map(createRound)] }
    case 'finish':
      return finish(game)
  }

  if (game.status !== 'playing') {
    return game
  }

  switch (action.type) {
    case 'unlock':
      return unlock(game, action.seconds)
    case 'guess':
      return guess(game, action.songId)
    case 'skip':
      return skip(game)
    case 'visit':
      return visit(game, action.roundIndex)
  }
}

function unlock(game: Game, seconds: number): Game {
  const { unlockedSeconds } = currentRound(game)
  const requestedSeconds = Math.min(roundToHundredth(seconds), PREVIEW_SECONDS)

  return requestedSeconds > unlockedSeconds
    ? updateCurrentRound(game, { unlockedSeconds: requestedSeconds })
    : game
}

function guess(game: Game, songId: number): Game {
  const { song, unlockedSeconds, wrongGuessIds } = currentRound(game)

  if (songId === song.id) {
    const points = pointsForCorrectGuess(unlockedSeconds, wrongGuessIds.length)
    return { ...updateCurrentRound(game, { outcome: 'guessed', points }), status: 'reviewing' }
  }

  return wrongGuessIds.includes(songId)
    ? game
    : updateCurrentRound(game, { wrongGuessIds: [...wrongGuessIds, songId] })
}

function skip(game: Game): Game {
  return {
    ...updateCurrentRound(game, { outcome: 'skipped' }),
    status: game.suddenDeath ? 'lost' : 'reviewing',
  }
}

function visit(game: Game, roundIndex: number): Game {
  return game.rounds[roundIndex]?.outcome === 'playing' ? { ...game, roundIndex } : game
}

function moveToNextRound(game: Game): Game {
  const roundIndex = nextRoundIndex(game)

  if (roundIndex !== undefined) {
    return { ...game, status: 'playing', roundIndex }
  }

  return game.isEndless ? game : finish(game)
}

function finish(game: Game): Game {
  const rounds = finishedRounds(game)

  return rounds.length === 0
    ? game
    : { ...game, status: 'finished', rounds, roundIndex: rounds.length - 1 }
}

function updateCurrentRound(game: Game, changes: Partial<Round>): Game {
  return {
    ...game,
    rounds: game.rounds.map((round, index) =>
      index === game.roundIndex ? { ...round, ...changes } : round,
    ),
  }
}
