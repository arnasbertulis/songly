import { useEffect, useState } from 'react'
import type { Song } from '../game/song'
import { COVER_SERVERS, coverUrl } from '../songs/covers'

const FIRST_PATIENCE_MS = 2_000
const MAX_PATIENCE_MS = 16_000

type CoverProps = {
  song: Song
  size: number
  className: string
  isLazy?: boolean
}

export function Cover({ song, size, className, isLazy = false }: CoverProps) {
  const [attempt, setAttempt] = useState(0)
  const [loadedAttempt, setLoadedAttempt] = useState<number>()
  const isLoaded = loadedAttempt !== undefined
  // The previous request stays alive, because a slow server may still answer before the next one.
  const requests = isLoaded ? [loadedAttempt] : [attempt - 1, attempt].filter((index) => index >= 0)

  useEffect(() => {
    if (isLoaded) {
      return
    }

    const patience = Math.min(FIRST_PATIENCE_MS * 2 ** attempt, MAX_PATIENCE_MS)
    const timer = setTimeout(() => setAttempt(attempt + 1), patience)

    return () => clearTimeout(timer)
  }, [isLoaded, attempt])

  function handleError(failedAttempt: number) {
    if (failedAttempt === attempt && attempt < COVER_SERVERS.length - 1) {
      setAttempt(attempt + 1)
    }
  }

  return (
    <span className={`relative block overflow-hidden ${className}`}>
      {requests.map((index) => (
        <img
          key={index}
          src={coverUrl(
            song,
            size,
            COVER_SERVERS[index % COVER_SERVERS.length] ?? COVER_SERVERS[0],
          )}
          alt=""
          loading={isLazy ? 'lazy' : 'eager'}
          className="absolute inset-0 size-full"
          onLoad={() => setLoadedAttempt(index)}
          onError={() => handleError(index)}
        />
      ))}
    </span>
  )
}
