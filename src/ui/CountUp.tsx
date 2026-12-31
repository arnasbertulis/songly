import { useEffect, useState } from 'react'
import { useText } from '../text/text'
import { prefersReducedMotion } from './prefersReducedMotion'

const DURATION_MS = 1_400

export function CountUp({ value }: { value: number }) {
  const text = useText()
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0))

  useEffect(() => {
    if (prefersReducedMotion()) {
      return
    }

    let startedAt: number | undefined
    let frame = requestAnimationFrame(function countUp(now) {
      startedAt ??= now
      const progress = Math.min((now - startedAt) / DURATION_MS, 1)

      setShown(Math.round(value * slowDown(progress)))

      if (progress < 1) {
        frame = requestAnimationFrame(countUp)
      }
    })

    return () => cancelAnimationFrame(frame)
  }, [value])

  return (
    <>
      <span aria-hidden>{text.number(shown)}</span>
      <span className="sr-only">{text.points(value)}</span>
    </>
  )
}

function slowDown(progress: number): number {
  return 1 - (1 - progress) ** 3
}
