import { useEffect, useState } from 'react'
import type { Song } from '../game/song'
import { COVER_SERVERS, coverUrl } from '../songs/covers'

const PATIENCE_MS = 2_000

type CoverProps = {
  song: Song
  size: number
  className: string
  isLazy?: boolean
}

export function Cover({ song, size, className, isLazy = false }: CoverProps) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const canSwitchServer = !isLoaded && attempt < COVER_SERVERS.length - 1

  useEffect(() => {
    if (!canSwitchServer) {
      return
    }

    const timer = setTimeout(() => setAttempt(attempt + 1), PATIENCE_MS)

    return () => clearTimeout(timer)
  }, [canSwitchServer, attempt])

  return (
    <img
      src={coverUrl(song, size, COVER_SERVERS[attempt] ?? COVER_SERVERS[0])}
      alt=""
      loading={isLazy ? 'lazy' : 'eager'}
      className={className}
      onLoad={() => setIsLoaded(true)}
    />
  )
}
