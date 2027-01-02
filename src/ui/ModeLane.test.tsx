import { render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ModeLane } from './ModeLane'

const animate = vi.fn(() => ({ cancel: vi.fn() }))
let isMotionReduced = false

beforeEach(() => {
  isMotionReduced = false
  vi.stubGlobal('matchMedia', () => ({ matches: isMotionReduced }))
  Object.assign(Element.prototype, { animate })
})

afterEach(() => {
  vi.unstubAllGlobals()
  animate.mockClear()
  Reflect.deleteProperty(Element.prototype, 'animate')
})

function lane(previousBest?: number) {
  return (
    <ModeLane
      mode="global"
      name="Global"
      notes={[]}
      highScore={30_000}
      previousBest={previousBest}
      isChosen
      isDisabled={false}
      onStart={vi.fn()}
    />
  )
}

test('the marker glides once from the old best to the new one', () => {
  const { rerender } = render(lane(20_000))

  expect(animate).toHaveBeenCalledExactlyOnceWith(
    { transform: ['translateX(-20%)', 'none'] },
    { duration: 600, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
  )

  rerender(lane())
  expect(animate).toHaveBeenCalledOnce()
})

test('the marker stays still without a new best', () => {
  render(lane())

  expect(animate).not.toHaveBeenCalled()
})

test('the marker stays still when motion is reduced', () => {
  isMotionReduced = true
  render(lane(20_000))

  expect(animate).not.toHaveBeenCalled()
})
