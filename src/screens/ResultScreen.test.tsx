import { render, screen } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { startGame, type Game } from '../game/game'
import { createTestSong } from '../testSong'
import { ResultScreen } from './ResultScreen'

type GameResult = {
  points: number
  previousHighScore?: number
  isEndless?: boolean
  isRanked?: boolean
  notice?: string
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))

  return () => vi.unstubAllGlobals()
})

function showResult({
  points,
  previousHighScore = 0,
  isEndless = false,
  isRanked = true,
  notice,
}: GameResult) {
  const game = startGame([createTestSong()], { suddenDeath: false, isEndless })
  const rounds: Game['rounds'] = game.rounds.map((round) => ({
    ...round,
    points,
    outcome: points > 0 ? 'guessed' : 'skipped',
  }))

  render(
    <ResultScreen
      headerControls={{
        volume: 1,
        onChangeVolume: () => undefined,
        onOpenSettings: () => undefined,
      }}
      game={{ ...game, rounds, status: 'finished' }}
      previousHighScore={previousHighScore}
      isRanked={isRanked}
      isLoading={false}
      onNewGame={() => undefined}
      onOpenMenu={() => undefined}
      notice={notice}
    />,
  )

  return screen.getByRole('heading')
}

test('the final score is focused and described by how well it went', () => {
  const heading = showResult({ points: 9_000, previousHighScore: 7_500 })

  expect(heading).toHaveFocus()
  expect(heading).toHaveAccessibleName('Final score 9,000 points')
  expect(heading).toHaveAccessibleDescription('New high score, 1,500 more than before')
})

test('a first high score is not compared with anything', () => {
  expect(showResult({ points: 9_000 })).toHaveAccessibleDescription('New high score')
})

test('a lower score is compared with the best one', () => {
  const heading = showResult({ points: 0, previousHighScore: 7_500 })

  expect(heading).toHaveAccessibleDescription('Your best is 7,500')
})

test('a first game without points does not mention a best score', () => {
  expect(showResult({ points: 0 })).toHaveAccessibleDescription('')
})

test('an endless game explains why it is not a high score', () => {
  const heading = showResult({ points: 9_000, isEndless: true, isRanked: false })

  expect(heading).toHaveAccessibleDescription(
    '1 of 1 songs guessed High scores only count in 5-song games.',
  )
})

test('a game with chosen artists explains why it is not a high score', () => {
  expect(showResult({ points: 9_000, isRanked: false })).toHaveAccessibleDescription(
    'High scores only count when you play with all artists.',
  )
})

test('a problem with the next game is shown without hiding the results', () => {
  const heading = showResult({ points: 9_000, notice: 'The songs could not be loaded.' })

  expect(screen.getByRole('alert')).toHaveTextContent('The songs could not be loaded.')
  expect(heading).toBeVisible()
})
