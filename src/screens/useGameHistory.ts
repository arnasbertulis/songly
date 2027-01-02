import { useEffect, useEffectEvent, useRef } from 'react'

type GameHistoryEvents = {
  onBack: () => void
  onForward: () => void
}

/** Gives the game one history entry of its own, so that Back leads from a game to the menu. */
export function useGameHistory(hasGame: boolean, { onBack, onForward }: GameHistoryEvents) {
  const isLeaving = useRef(false)

  const handleMove = useEffectEvent(() => {
    const wasLeaving = isLeaving.current
    isLeaving.current = false

    if (!hasGame) {
      return
    }

    if (isAtGame()) {
      onForward()
    } else if (wasLeaving) {
      // The next game began before the browser had left the entry of the previous one.
      addGameEntry()
    } else {
      onBack()
    }
  })

  useEffect(() => {
    const onMove = () => handleMove()

    addEventListener('popstate', onMove)
    return () => removeEventListener('popstate', onMove)
  }, [])

  useEffect(() => {
    if (hasGame && !isAtGame()) {
      addGameEntry()
    }
  }, [hasGame])

  function leaveGameEntry() {
    if (isAtGame() && !isLeaving.current) {
      isLeaving.current = true
      history.back()
    }
  }

  function returnToGameEntry() {
    if (!isAtGame()) {
      history.forward()
    }
  }

  return { leaveGameEntry, returnToGameEntry }
}

function addGameEntry() {
  history.pushState({ isGame: true }, '')
}

function isAtGame(): boolean {
  return (history.state as { isGame?: boolean } | null)?.isGame === true
}
