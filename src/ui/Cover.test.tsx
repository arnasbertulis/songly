import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createTestSong } from '../testSong'
import { Cover } from './Cover'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function renderCover() {
  const { container } = render(<Cover song={createTestSong()} size={100} className="size-10" />)
  const images = () => [...container.querySelectorAll('img')]

  return {
    image: (index: number) => images()[index] as HTMLImageElement,
    servers: () => images().map(({ src }) => new URL(src).hostname.split('.')[0]),
  }
}

const wait = (milliseconds: number) =>
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })

test('keeps waiting for a slow server while it asks the next one', () => {
  const { image, servers } = renderCover()

  wait(2_000)
  expect(servers()).toEqual(['is1-ssl', 'is2-ssl'])

  fireEvent.load(image(0))
  wait(60_000)
  expect(servers()).toEqual(['is1-ssl'])
})

test('asks the next server at once after an error', () => {
  const { image, servers } = renderCover()

  fireEvent.error(image(0))
  expect(servers()).toEqual(['is1-ssl', 'is2-ssl'])
})

test('starts again with the first server when none of them answers', () => {
  const { image, servers } = renderCover()

  fireEvent.error(image(0))
  fireEvent.error(image(1))
  fireEvent.error(image(1))
  expect(servers()).toEqual(['is2-ssl', 'is3-ssl'])

  wait(8_000)
  expect(servers()).toEqual(['is3-ssl', 'is1-ssl'])
})
