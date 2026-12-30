import { describe, expect, test } from 'vitest'
import { currentRound, startGame, totalPoints, updateGame, type GameAction } from './game'
import { DIFFICULTIES, type Song } from './song'

const songs: Song[] = DIFFICULTIES.map((difficulty, index) => ({
  id: index + 1,
  title: `Song ${index + 1}`,
  artist: `Artist ${index + 1}`,
  artistId: index + 1,
  country: 'us',
  difficulty,
}))

function play(actions: GameAction[], suddenDeath = false) {
  return actions.reduce(updateGame, startGame(songs, suddenDeath))
}

test('starts on the easy song with 0.1 seconds unlocked', () => {
  const round = currentRound(play([]))

  expect(round.song.difficulty).toBe('easy')
  expect(round.unlockedSeconds).toBe(0.1)
})

test('guessing every song at 0.1 seconds scores 50,000 points', () => {
  const game = play(
    songs.flatMap((song): GameAction[] => [
      { type: 'guess', songId: song.id },
      { type: 'continue' },
    ]),
  )

  expect(game.status).toBe('finished')
  expect(totalPoints(game)).toBe(50_000)
})

describe('unlocking', () => {
  test('lowers the points for a correct guess', () => {
    const game = play([
      { type: 'unlock', seconds: 1 },
      { type: 'guess', songId: 1 },
    ])

    expect(totalPoints(game)).toBe(7_174)
  })

  test('never takes back time that is already unlocked', () => {
    const game = play([
      { type: 'unlock', seconds: 5 },
      { type: 'unlock', seconds: 2 },
    ])

    expect(currentRound(game).unlockedSeconds).toBe(5)
  })

  test('stops at the end of the preview', () => {
    const game = play([{ type: 'unlock', seconds: 45 }])

    expect(currentRound(game).unlockedSeconds).toBe(30)
  })

  test('keeps repeated small steps exact', () => {
    const game = play([
      { type: 'unlock', seconds: 0.1 + 0.1 },
      { type: 'unlock', seconds: 0.2 + 0.1 },
    ])

    expect(currentRound(game).unlockedSeconds).toBe(0.3)
  })
})

describe('wrong guesses', () => {
  test('keep the round going and cost points', () => {
    const wrong = play([{ type: 'guess', songId: 4 }])
    const correct = updateGame(wrong, { type: 'guess', songId: 1 })

    expect(wrong.status).toBe('playing')
    expect(totalPoints(correct)).toBe(9_500)
  })

  test('are only charged once per song', () => {
    const game = play([
      { type: 'guess', songId: 4 },
      { type: 'guess', songId: 4 },
      { type: 'guess', songId: 1 },
    ])

    expect(totalPoints(game)).toBe(9_500)
  })

  test('do not end a sudden death game', () => {
    expect(play([{ type: 'guess', songId: 4 }], true).status).toBe('playing')
  })
})

describe('skipping', () => {
  test('scores nothing and moves on to the next difficulty', () => {
    const game = play([{ type: 'skip' }, { type: 'continue' }])

    expect(totalPoints(game)).toBe(0)
    expect(currentRound(game).song.difficulty).toBe('normal')
  })

  test('loses a sudden death game', () => {
    const game = play([{ type: 'skip' }], true)

    expect(game.status).toBe('lost')
    expect(updateGame(game, { type: 'continue' })).toBe(game)
  })
})

test('ignores guesses while the answer is shown', () => {
  const game = play([{ type: 'guess', songId: 1 }])

  expect(updateGame(game, { type: 'guess', songId: 2 })).toBe(game)
})
