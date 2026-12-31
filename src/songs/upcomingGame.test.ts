import { expect, test, vi } from 'vitest'
import { createUpcomingGame } from './upcomingGame'

test('hands over the prepared game once', async () => {
  const load = vi.fn((mode: string) => Promise.resolve(`${mode} game ${load.mock.calls.length}`))
  const { prepare, take } = createUpcomingGame(load)

  await prepare('global')

  expect(await take('global')).toBe('global game 1')
  expect(await take('global')).toBe('global game 2')
})

test('loads another game when the options changed', async () => {
  const { prepare, take } = createUpcomingGame((mode: string) => Promise.resolve(mode))

  await prepare('global')

  expect(await take('lithuanian')).toBe('lithuanian')
})

test('tries again after a failure', async () => {
  const load = vi.fn(() => Promise.resolve('game')).mockRejectedValueOnce(new Error('Offline'))
  const { prepare, take } = createUpcomingGame(load)

  await expect(prepare('global')).rejects.toThrow('Offline')
  expect(await take('global')).toBe('game')
})
