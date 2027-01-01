import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { DEFAULT_GAME_OPTIONS } from '../storage/gameOptions'
import { NO_HIGH_SCORES } from '../storage/progress'
import { defaultSettings } from '../storage/settings'
import { en } from '../text/en'
import { StartScreen } from './StartScreen'

const onStart = vi.fn()

beforeEach(() => onStart.mockClear())

function startScreen(changes: Partial<Parameters<typeof StartScreen>[0]> = {}) {
  return (
    <StartScreen
      headerControls={{ volume: 1, onChangeVolume: vi.fn(), onOpenSettings: vi.fn() }}
      settings={defaultSettings()}
      highScores={NO_HIGH_SCORES}
      isLoading={false}
      problem={undefined}
      onChangeSettings={vi.fn()}
      gameOptions={DEFAULT_GAME_OPTIONS}
      onChangeGameOptions={vi.fn()}
      onStart={onStart}
      {...changes}
    />
  )
}

test('explains the game until there is a high score', () => {
  const { rerender } = render(startScreen())
  expect(screen.getByText(en.intro)).toBeVisible()

  rerender(startScreen({ highScores: { global: 0, lithuanian: 12_000 } }))
  expect(screen.queryByText(en.intro)).not.toBeInTheDocument()
})

test('describes what sudden death does', () => {
  render(startScreen())

  expect(screen.getByRole('switch', { name: en.suddenDeath })).toHaveAccessibleDescription(
    en.suddenDeathRule,
  )
})

test('starts at once on a first visit', async () => {
  render(startScreen())
  await userEvent.click(screen.getByRole('button', { name: 'Global' }))

  expect(onStart).toHaveBeenCalledExactlyOnceWith('global')
})

test('ignores the second half of a double click that opened the menu', async () => {
  render(startScreen({ isReturning: true }))
  await userEvent.click(screen.getByRole('button', { name: 'Global' }))

  expect(onStart).not.toHaveBeenCalled()
})

test('locks the choices while a game is loading', () => {
  render(startScreen({ isLoading: true }))

  expect(screen.getByRole('radio', { name: 'Endless' })).toBeDisabled()
  expect(screen.getByRole('switch', { name: en.suddenDeath })).toBeDisabled()
  expect(screen.getByRole('button', { name: en.allArtists })).toBeDisabled()
})
