import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

afterEach(() => vi.unstubAllGlobals())

test('remembers the chosen length and sudden death', async () => {
  const { unmount } = render(<App />)
  await userEvent.click(screen.getByRole('radio', { name: 'Endless' }))
  await userEvent.click(screen.getByRole('switch', { name: 'Sudden death' }))
  unmount()
  render(<App />)

  expect(screen.getByRole('radio', { name: 'Endless' })).toBeChecked()
  expect(screen.getByRole('switch', { name: 'Sudden death' })).toBeChecked()
})

test('explains what to do when the songs cannot be loaded', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new Error('Offline')))
  render(<App />)
  await userEvent.click(screen.getByRole('button', { name: 'Lithuanian' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Check your connection')
})
