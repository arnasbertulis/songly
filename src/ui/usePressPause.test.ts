import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { usePressPause } from './usePressPause'

beforeEach(() => vi.useFakeTimers())

afterEach(() => vi.useRealTimers())

test('pauses presses for half a second at first and again on demand', () => {
  const { result } = renderHook(() => usePressPause())
  const wait = (milliseconds: number) =>
    act(() => {
      vi.advanceTimersByTime(milliseconds)
    })

  expect(result.current.isPaused).toBe(true)
  wait(500)
  expect(result.current.isPaused).toBe(false)

  act(result.current.pause)
  wait(300)
  act(result.current.pause)
  wait(300)
  expect(result.current.isPaused).toBe(true)
  wait(200)
  expect(result.current.isPaused).toBe(false)
})
