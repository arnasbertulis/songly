import { FIRST_UNLOCK_SECONDS, PREVIEW_SECONDS, pointsForCorrectGuess } from './scoring'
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

export type Game = {
  suddenDeath: boolean
  status: GameStatus
  rounds: Round[]
  roundIndex: number
}

export type GameAction =
  | { type: 'unlock'; seconds: number }
  | { type: 'guess'; songId: number }
  | { type: 'skip' }
  | { type: 'continue' }

export function startGame(songs: Song[], suddenDeath: boolean): Game {
  if (songs.length === 0) {
    throw new Error('A game needs at least one song')
  }

  return {
    suddenDeath,
    status: 'playing',
    roundIndex: 0,
    rounds: songs.map((song) => ({
      song,
      unlockedSeconds: FIRST_UNLOCK_SECONDS,
      wrongGuessIds: [],
      outcome: 'playing',
      points: 0,
    })),
  }
}

export function currentRound(game: Game): Round {
  const round = game.rounds[game.roundIndex]

  if (!round) {
    throw new Error(`Round ${game.roundIndex} does not exist`)
  }

  return round
}

export function totalPoints(game: Game): number {
  return game.rounds.reduce((total, round) => total + round.points, 0)
}

export function updateGame(game: Game, action: GameAction): Game {
  if (action.type === 'continue') {
    return game.status === 'reviewing' ? moveToNextRound(game) : game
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
  }
}

function unlock(game: Game, seconds: number): Game {
  const { unlockedSeconds } = currentRound(game)
  const requestedSeconds = Math.min(roundToTenth(seconds), PREVIEW_SECONDS)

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

function moveToNextRound(game: Game): Game {
  const isLastRound = game.roundIndex === game.rounds.length - 1

  return isLastRound
    ? { ...game, status: 'finished' }
    : { ...game, status: 'playing', roundIndex: game.roundIndex + 1 }
}

function updateCurrentRound(game: Game, changes: Partial<Round>): Game {
  return {
    ...game,
    rounds: game.rounds.map((round, index) =>
      index === game.roundIndex ? { ...round, ...changes } : round,
    ),
  }
}

function roundToTenth(seconds: number): number {
  return Math.round(seconds * 10) / 10
}
