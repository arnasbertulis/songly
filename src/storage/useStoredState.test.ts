import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useStoredState } from './useStoredState'

const isNumber = (value: unknown) => typeof value === 'number'
const useScore = () => useStoredState('score', 0, isNumber)

beforeEach(() => localStorage.clear())

afterEach(() => vi.restoreAllMocks())

test('brings back the saved value', () => {
  const { result } = renderHook(useScore)
  act(() => result.current[1](() => 42))

  expect(renderHook(useScore).result.current[0]).toBe(42)
})

test.each(['not json', '"text"', 'null'])('ignores the broken value %s', (stored) => {
  localStorage.setItem('score', stored)

  expect(renderHook(useScore).result.current[0]).toBe(0)
})

test('updates start from what another tab saved', () => {
  const { result } = renderHook(useScore)
  localStorage.setItem('score', '40')
  act(() => result.current[1]((score) => score + 2))

  expect(result.current[0]).toBe(42)
  expect(localStorage.getItem('score')).toBe('42')
})

test('shows what another tab saved', () => {
  const { result } = renderHook(useScore)
  localStorage.setItem('score', '42')
  act(() => void dispatchEvent(new StorageEvent('storage', { key: 'score' })))

  expect(result.current[0]).toBe(42)
})

test('a hidden tab catches up when it is shown again', () => {
  const isHidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
  const { result } = renderHook(useScore)
  localStorage.setItem('score', '42')
  act(() => void dispatchEvent(new StorageEvent('storage', { key: 'score' })))
  expect(result.current[0]).toBe(0)

  isHidden.mockReturnValue(false)
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  expect(result.current[0]).toBe(42)
})

test('keeps working when the browser does not allow saving', () => {
  vi.spyOn(console, 'warn').mockReturnValue()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Not allowed')
  })
  const { result } = renderHook(useScore)
  act(() => result.current[1]((score) => score + 1))
  act(() => result.current[1]((score) => score + 1))

  expect(result.current[0]).toBe(2)
})
