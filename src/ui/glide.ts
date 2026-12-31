import { flushSync } from 'react-dom'
import { prefersReducedMotion } from './prefersReducedMotion'

const GLIDE = { duration: 500, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' }
const FADE = { duration: 300, easing: 'ease-out' }

export function glide(update: () => void) {
  const before = findWave()?.getBoundingClientRect()

  flushSync(update)

  if (before && !prefersReducedMotion()) {
    moveWaveFrom(before)
  }
}

function moveWaveFrom(before: DOMRect) {
  const wave = findWave()

  if (!wave) {
    return
  }

  const after = wave.getBoundingClientRect()
  const surroundings = [...document.querySelectorAll('main > *')].filter(
    (element) => !element.contains(wave),
  )

  wave.animate(
    {
      transformOrigin: ['top', 'top'],
      transform: [
        `translateY(${before.top - after.top}px) scaleY(${before.height / after.height})`,
        'none',
      ],
    },
    GLIDE,
  )
  surroundings.forEach((element) => element.animate({ opacity: [0, 1] }, FADE))
}

function findWave(): Element | null {
  return document.querySelector('[data-gliding-wave]')
}
