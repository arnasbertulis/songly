import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { useStoredState } from './useStoredState'

const isNumber = (value: unknown) => typeof value === 'number'
const useScore = () => useStoredState('score', 0, isNumber)

beforeEach(() => localStorage.clear())

test('brings back the saved value', () => {
  const { result } = renderHook(useScore)
  act(() => result.current[1](42))

  expect(renderHook(useScore).result.current[0]).toBe(42)
})

test.each(['not json', '"text"', 'null'])('ignores the broken value %s', (stored) => {
  localStorage.setItem('score', stored)

  expect(renderHook(useScore).result.current[0]).toBe(0)
})
