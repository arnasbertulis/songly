import { useEffect, useId, useRef } from 'react'
import { totalPoints, type Game } from '../game/game'
import { MAX_SONG_POINTS } from '../game/scoring'
import { SONGS_PER_GAME } from '../songs/pickSongs'
import { useText } from '../text/text'
import { Button } from '../ui/Button'
import { Cover } from '../ui/Cover'
import { CountUp } from '../ui/CountUp'
import { Header, type HeaderControls } from '../ui/Header'
import { usePressPause } from '../ui/usePressPause'

const FILL_MS = 500
const STAGGER_MS = 80

type ResultScreenProps = {
  headerControls: HeaderControls
  game: Game
  previousHighScore: number
  isRanked: boolean
  isLoading: boolean
  onNewGame: () => void
  onOpenMenu: () => void
  notice?: string
}

export function ResultScreen({
  headerControls,
  game,
  previousHighScore,
  isRanked,
  isLoading,
  onNewGame,
  onOpenMenu,
  notice,
}: ResultScreenProps) {
  const text = useText()
  const total = totalPoints(game)
  const heading = useRef<HTMLHeadingElement>(null)
  const commentId = useId()
  const { isPaused } = usePressPause()
  const fillDelay = (index: number) => Math.min(index, SONGS_PER_GAME - 1) * STAGGER_MS
  const countingMs = fillDelay(game.rounds.length - 1) + FILL_MS
  const guessedCount = game.rounds.filter(({ outcome }) => outcome === 'guessed').length

  useEffect(() => {
    document.documentElement.scrollTop = 0
    heading.current?.focus()
  }, [])

  function comments(): string[] {
    if (game.isEndless) {
      return [text.guessedCount(guessedCount, game.rounds.length), text.unrankedEndless]
    }

    if (!isRanked) {
      return [text.unrankedGame]
    }

    if (total > previousHighScore) {
      return [
        previousHighScore > 0 ? text.newHighScoreBy(total - previousHighScore) : text.newHighScore,
      ]
    }

    return previousHighScore > 0 ? [text.highScoreToBeat(previousHighScore)] : []
  }

  return (
    <>
      <Header {...headerControls} onOpenMenu={onOpenMenu} />
      <main className="mx-auto grid w-full max-w-2xl flex-1 grid-cols-1 content-center gap-8 px-5 pt-2 pb-10 short:gap-4 short:pt-0 short:pb-4">
        <div className="order-first animate-pop text-center">
          <h1
            ref={heading}
            tabIndex={-1}
            aria-describedby={commentId}
            className="grid outline-none"
          >
            <span className="text-lg text-soft sm:text-xl">{text.finalScore}</span>{' '}
            <span className="text-7xl font-semibold tracking-tight tabular-nums sm:text-8xl short:text-6xl">
              <CountUp value={total} durationMs={countingMs} />
            </span>
          </h1>
          <div
            id={commentId}
            className="mt-2 animate-appear text-lg text-balance sm:text-xl short:mt-1"
            style={{ animationDelay: `${countingMs}ms` }}
          >
            {comments().map((comment) => (
              <p key={comment} className="not-first:text-base not-first:text-soft">
                {comment}
              </p>
            ))}
          </div>
        </div>
        <ol className="grid grid-cols-1 gap-4 text-lg short:gap-2">
          {game.rounds.map(({ song, points, outcome, unlockedSeconds }, index) => (
            <li key={index} data-accent={song.difficulty} className="flex items-center gap-4">
              <Cover song={song} size={200} className="size-14 shrink-0 rounded-2xl bg-line" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-4">
                  <span className="truncate font-medium">{song.title}</span>
                  <span className="tabular-nums">
                    {outcome === 'guessed' ? text.number(points) : text.skipped}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-base text-soft">
                  <span className="truncate">{song.artist}</span>
                  <span className="whitespace-nowrap tabular-nums">
                    {text.difficulties[song.difficulty]}
                    {outcome === 'guessed' && `, ${text.preciseSeconds(unlockedSeconds)}`}
                  </span>
                </div>
                <div
                  aria-hidden
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-line forced-colors:border forced-colors:bg-canvas"
                >
                  <div
                    className="waiting-bar h-full animate-fill rounded-full"
                    style={{
                      width: `${(points / MAX_SONG_POINTS) * 100}%`,
                      animationDelay: `${fillDelay(index)}ms`,
                    }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div
          className={`flex flex-wrap justify-center gap-3 text-lg sideways:order-first ${game.rounds.length > SONGS_PER_GAME ? 'order-first' : ''} ${isPaused ? 'pointer-events-none' : ''}`}
        >
          {notice && (
            <p role="alert" className="w-full text-center">
              {notice}
            </p>
          )}
          <Button look="main" aria-disabled={isLoading} onClick={isLoading ? undefined : onNewGame}>
            {isLoading ? text.loadingSongs : text.newGame}
          </Button>
          <Button onClick={onOpenMenu}>{text.menu}</Button>
        </div>
      </main>
    </>
  )
}
