import { useEffect, useState } from 'react'

const DOUBLE_CLICK_MS = 500

/** Tells whether presses should be ignored because they may be the second half of a double click. */
export function usePressPause() {
  const [pauses, setPauses] = useState(1)
  const [finishedPauses, setFinishedPauses] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setFinishedPauses(pauses), DOUBLE_CLICK_MS)

    return () => clearTimeout(timer)
  }, [pauses])

  return { isPaused: pauses !== finishedPauses, pause: () => setPauses((count) => count + 1) }
}
