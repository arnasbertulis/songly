import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { MAX_SONG_POINTS } from '../game/scoring'
import { DIFFICULTIES } from '../game/song'
import { SONGS_PER_GAME } from '../songs/pickSongs'
import { PlayIcon } from './icons'
import { prefersReducedMotion } from './prefersReducedMotion'

const BAR_COUNT = 80
const BEST_POSSIBLE_SCORE = SONGS_PER_GAME * MAX_SONG_POINTS
const MARKER_GLIDE = { duration: 600, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }
const LANE_ACCENTS = { global: DIFFICULTIES[0], lithuanian: DIFFICULTIES[3] }

type ModeLaneProps = {
  mode: keyof typeof LANE_ACCENTS
  name: string
  notes: string[]
  highScore: number
  previousBest?: number
  isChosen: boolean
  isDisabled: boolean
  onStart: () => void
}

export function ModeLane({
  mode,
  name,
  notes,
  highScore,
  previousBest,
  isChosen,
  isDisabled,
  onStart,
}: ModeLaneProps) {
  const reached = highScore / BEST_POSSIBLE_SCORE
  const hasScore = highScore > 0

  return (
    <button
      type="button"
      data-accent={LANE_ACCENTS[mode]}
      disabled={isDisabled}
      onClick={onStart}
      className="group grid grid-cols-1 gap-3 rounded-3xl text-left outline-offset-8 select-none disabled:cursor-default"
    >
      <span className="flex items-end justify-between gap-4">
        <span className="text-[min(3rem,13vw)] leading-none font-semibold tracking-tight sm:text-7xl">
          {name}
        </span>
        <span className="grid text-right text-base leading-snug text-soft tabular-nums sm:text-lg">
          {notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
          {notes.length === 0 && <PlayIcon />}
        </span>
      </span>
      <span
        aria-hidden
        data-gliding-wave={isChosen || undefined}
        className="relative flex h-16 items-center justify-around sm:h-20"
      >
        {Array.from({ length: BAR_COUNT }, (_, bar) => {
          const isReached = bar / BAR_COUNT < reached
          const isBehindMarker = hasScore && Math.abs(bar + 0.5 - reached * BAR_COUNT) < 0.8
          const isWaving = isReached || !hasScore

          return (
            <i
              key={bar}
              className={`min-h-1 w-0.75 rounded-full sm:w-1.25 transition-[background-color,opacity] duration-300 ${isReached ? 'waiting-bar' : 'bg-dot'} ${isBehindMarker ? 'invisible' : ''} ${isWaving ? 'swaying-bar group-hover:bright-bar group-focus-visible:bright-bar' : ''}`}
              style={
                {
                  height: isWaving ? `${barHeight(mode, bar) * 100}%` : 0,
                  '--bar': bar,
                } as CSSProperties
              }
            />
          )
        })}
        {hasScore && <BestMarker highScore={highScore} previousBest={previousBest} />}
      </span>
    </button>
  )
}

function BestMarker({ highScore, previousBest }: { highScore: number; previousBest?: number }) {
  const track = useRef<HTMLSpanElement>(null)
  const [start] = useState(previousBest)
  const percent = (highScore / BEST_POSSIBLE_SCORE) * 100

  useLayoutEffect(() => {
    if (start === undefined || prefersReducedMotion()) {
      return
    }

    const distance = (start / BEST_POSSIBLE_SCORE) * 100 - percent
    const motion = track.current?.animate(
      { transform: [`translateX(${distance}%)`, 'none'] },
      MARKER_GLIDE,
    )

    return () => motion?.cancel()
  }, [start, percent])

  return (
    <span ref={track} className="absolute inset-0">
      <span
        className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-ink"
        style={{ left: `${percent}%` }}
      />
    </span>
  )
}

function barHeight(mode: ModeLaneProps['mode'], bar: number): number {
  const position = bar + (mode === 'global' ? 0 : 31)
  const swell = Math.sin(position * 1.7) * 0.55 + Math.sin(position * 0.43 + 1) * 0.45

  return 0.2 + 0.55 * Math.min(Math.abs(swell + Math.sin(position * 3.1) * 0.2), 1)
}
