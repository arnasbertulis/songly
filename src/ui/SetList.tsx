import { useEffect, useRef } from 'react'
import type { Game, Round } from '../game/game'
import { SONGS_PER_GAME } from '../songs/pickSongs'
import { useText } from '../text/text'
import { Cover } from './Cover'

const NOTE = 'top-full mt-1 text-soft whitespace-nowrap'

type SetListProps = {
  game: Game
  onVisit: (roundIndex: number) => void
}

export function SetList({ game, onVisit }: SetListProps) {
  const { isEndless, rounds, roundIndex } = game
  const currentSlot = useRef<HTMLLIElement>(null)
  const firstIndex = isEndless ? Math.max(roundIndex + 1 - SONGS_PER_GAME, 0) : 0
  const visibleRounds = rounds.slice(firstIndex, isEndless ? roundIndex + 1 : undefined)

  useEffect(() => currentSlot.current?.focus(), [roundIndex])

  return (
    <div className="h-10 max-sm:in-searching:hidden sm:h-14 sideways:h-10">
      <ol className="group/songs z-10 -mx-1 flex justify-center text-sm max-sm:lang-lt:text-xs max-[19rem]:text-[3.5vw]! sm:text-base wide:absolute wide:top-3.25 wide:left-1/2 wide:-translate-x-1/2">
        {visibleRounds.map((round, slot) => {
          const index = firstIndex + slot
          const isCurrent = index === roundIndex
          const isFinished = round.outcome !== 'playing'

          return (
            <li
              key={index}
              ref={isCurrent ? currentSlot : undefined}
              data-accent={round.song.difficulty}
              data-finished={isFinished || undefined}
              tabIndex={isFinished ? 0 : -1}
              className="group relative w-1/5 rounded-lg sm:w-25"
            >
              {isFinished ? (
                <FinishedSong round={round} slot={slot} />
              ) : (
                <UpcomingSong
                  round={round}
                  isCurrent={isCurrent}
                  songNumber={isEndless ? index + 1 : undefined}
                  onVisit={() => onVisit(index)}
                />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

type UpcomingSongProps = {
  round: Round
  isCurrent: boolean
  songNumber: number | undefined
  onVisit: () => void
}

function UpcomingSong({ round, isCurrent, songNumber, onVisit }: UpcomingSongProps) {
  const text = useText()

  return (
    <button
      type="button"
      aria-current={isCurrent ? 'step' : undefined}
      onClick={onVisit}
      className="grid h-11 w-full justify-items-center gap-1.5 rounded-lg select-none"
    >
      <Line look={isCurrent ? 'turning-line' : 'bg-line'} />
      <span
        className={`flex h-5 items-center whitespace-nowrap transition-colors sm:h-7.5 ${isCurrent ? 'font-medium' : 'text-soft group-hover:text-ink'}`}
      >
        {text.difficulties[round.song.difficulty]}
      </span>
      {songNumber && (
        <span
          className={`absolute tabular-nums group-has-[[data-finished]:is(:hover,:focus)]/songs:invisible ${NOTE}`}
        >
          {text.songNumber(songNumber)}
        </span>
      )}
    </button>
  )
}

function FinishedSong({ round, slot }: { round: Round; slot: number }) {
  const { song, outcome, points } = round
  const text = useText()

  return (
    <div className="grid h-11 justify-items-center gap-1.5">
      <Line look={outcome === 'guessed' ? 'waiting-bar' : 'bg-line'} />
      <span className="flex h-5 items-center gap-2 font-medium tabular-nums sm:h-7.5">
        <Cover song={song} size={100} className="size-7 rounded-md bg-line max-sm:hidden" />
        <span className="sr-only">
          {text.difficulties[song.difficulty]}, {song.title}{' '}
        </span>
        {outcome === 'skipped' ? text.skipped : text.number(points)}
      </span>
      <span
        aria-hidden
        className={`absolute hidden max-w-44 truncate group-hover:block group-focus:block sm:max-w-80 ${NOTE} ${titlePlace(slot)}`}
      >
        {song.title}
      </span>
    </div>
  )
}

function Line({ look }: { look: string }) {
  return <span className={`h-0.75 w-11 rounded-full sm:w-21 ${look}`} />
}

function titlePlace(slot: number): string {
  const centred = 'left-1/2 -translate-x-1/2'

  if (slot === 0) {
    return `${centred} max-sm:left-1 max-sm:translate-x-0`
  }

  return slot === SONGS_PER_GAME - 1
    ? `${centred} max-sm:right-1 max-sm:left-auto max-sm:translate-x-0`
    : centred
}
