import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { levelNearPlayhead } from '../audio/spectrum'
import { positionOf, secondsAt, TIME_MARKS } from '../audio/timeline'
import { FIRST_UNLOCK_SECONDS, PREVIEW_SECONDS, roundToHundredth } from '../game/scoring'
import { useText } from '../text/text'
import { prefersReducedMotion } from './prefersReducedMotion'

const SNAP_PIXELS = 14
const MARK_CLEARANCE_BARS = 3.6
const MARKER_CLEARANCE_BARS = 0.9
const LOUDEST_STRETCH = 0.25
const RESTING_SHARE = 0.95 / (1 + LOUDEST_STRETCH)
const MARKER_LOOKS = { resting: '', held: 'scale-86', released: 'animate-release' }
const MARKS_TOO_CLOSE_ON_PHONES = [0.5, 3]
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -0.01,
  ArrowDown: -0.01,
  ArrowRight: 0.01,
  ArrowUp: 0.01,
  PageDown: -1,
  PageUp: 1,
  Home: -PREVIEW_SECONDS,
  End: PREVIEW_SECONDS,
}

type WaveformProps = {
  heights: number[]
  unlockedSeconds: number
  markerSeconds: number
  isPlaying: boolean
  isLocked: boolean
  playPosition: () => number | null
  readSpectrum: () => Uint8Array
  onMoveMarker: (seconds: number) => void
}

export function Waveform({
  heights,
  unlockedSeconds,
  markerSeconds,
  isPlaying,
  isLocked,
  playPosition,
  readSpectrum,
  onMoveMarker,
}: WaveformProps) {
  const text = useText()
  const playhead = useRef<HTMLDivElement>(null)
  const bars = useRef<HTMLDivElement>(null)
  const dragOffset = useRef<number>(null)
  const [grip, setGrip] = useState<keyof typeof MARKER_LOOKS>('resting')
  const barCount = heights.length
  const unlocked = positionOf(unlockedSeconds)
  const marker = positionOf(markerSeconds)
  const visibleMarks = TIME_MARKS.filter((seconds) => {
    const barsFrom = (place: number) => (positionOf(seconds) - place) * barCount

    return (
      barsFrom(unlocked) > MARK_CLEARANCE_BARS && Math.abs(barsFrom(marker)) > MARK_CLEARANCE_BARS
    )
  })

  useEffect(() => {
    if (!isPlaying) {
      return
    }

    const dancingBars = prefersReducedMotion() ? [] : unlockedBarsIn(bars.current)
    let frame = requestAnimationFrame(function followSound() {
      const position = positionOf(playPosition() ?? 0)

      if (playhead.current) {
        playhead.current.style.left = percent(position)
      }

      moveBars(dancingBars, barCount, readSpectrum(), position)
      frame = requestAnimationFrame(followSound)
    })

    return () => {
      cancelAnimationFrame(frame)
      dancingBars.forEach(({ style }) => {
        style.scale = ''
      })
    }
  }, [isPlaying, unlocked, barCount, playPosition, readSpectrum])

  function startDragging(event: PointerEvent<HTMLDivElement>) {
    const position = pointerPosition(event)
    const { clientWidth } = event.currentTarget
    const distanceTo = (target: number) => Math.abs(target - position) * clientWidth
    const [nearest = position] = [marker, ...visibleMarks.map(positionOf)].toSorted(
      (first, second) => distanceTo(first) - distanceTo(second),
    )
    const target = distanceTo(nearest) <= SNAP_PIXELS ? nearest : position

    event.currentTarget.setPointerCapture(event.pointerId)
    setGrip('held')
    dragOffset.current = target - position
    onMoveMarker(secondsAt(position + dragOffset.current))
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (dragOffset.current !== null) {
      onMoveMarker(secondsAt(pointerPosition(event) + dragOffset.current))
    }
  }

  function stopDragging() {
    dragOffset.current = null
    setGrip('released')
  }

  function moveWithKeys(event: KeyboardEvent) {
    const step = KEY_STEPS[event.key]

    if (step) {
      event.preventDefault()
      onMoveMarker(secondsAt(positionOf(roundToHundredth(markerSeconds + step))))
    }
  }

  function barLook(position: number): string {
    const isBesideMarker = Math.abs(position - marker) * barCount < MARKER_CLEARANCE_BARS

    if (position <= unlocked) {
      return `flowing-bar min-h-2 w-0.75 sm:w-1.25 ${isBesideMarker ? 'invisible' : ''}`
    }

    return `size-0.75 sm:size-1 ${isBesideMarker ? 'invisible' : ''} ${position <= marker ? 'waiting-bar' : 'bg-dot'}`
  }

  const interactions = isLocked
    ? {}
    : {
        onPointerDown: startDragging,
        onPointerMove: drag,
        onPointerUp: stopDragging,
        onPointerCancel: stopDragging,
        onKeyDown: moveWithKeys,
      }

  return (
    <div className="relative mx-auto mt-7 mb-8.5 w-full max-w-220 max-sm:in-searching:hidden">
      <div
        role="slider"
        data-gliding-wave
        tabIndex={isLocked ? -1 : 0}
        aria-label={text.timeline}
        aria-disabled={isLocked}
        aria-valuemin={FIRST_UNLOCK_SECONDS}
        aria-valuemax={PREVIEW_SECONDS}
        aria-valuenow={markerSeconds}
        aria-valuetext={text.seconds(markerSeconds)}
        className={`group relative h-22 touch-none outline-none select-none before:absolute before:-inset-x-2 before:-top-4 before:-bottom-8 ${isLocked ? '' : 'cursor-ew-resize'}`}
        {...interactions}
      >
        <div
          ref={bars}
          aria-hidden
          className="grid h-full auto-cols-fr grid-flow-col grid-rows-1 place-items-center"
        >
          {heights.map((height, bar) => {
            const position = (bar + 0.5) / barCount

            return (
              <i
                key={bar}
                data-unlocked={position <= unlocked || undefined}
                className={`shrink-0 rounded-full transition-[height] duration-300 ${barLook(position)}`}
                style={
                  {
                    height: position <= unlocked ? percent(height * RESTING_SHARE) : undefined,
                    '--bar': bar,
                  } as CSSProperties
                }
              />
            )
          })}
        </div>
        {visibleMarks.map((seconds) => (
          <span
            key={seconds}
            aria-hidden
            className={`pointer-events-none absolute top-1/2 mt-4 text-base leading-none whitespace-nowrap text-soft ${seconds === PREVIEW_SECONDS ? '-translate-x-full' : '-translate-x-1/2'} ${MARKS_TOO_CLOSE_ON_PHONES.includes(seconds) ? 'max-sm:hidden' : ''}`}
            style={{ left: percent(positionOf(seconds)) }}
          >
            {text.seconds(seconds)}
          </span>
        ))}
        {!isLocked && (
          <div
            aria-hidden
            className={`pointer-events-none absolute -inset-y-1.25 w-0.75 -translate-x-1/2 rounded-full bg-ink outline-offset-4 outline-ink transition-[scale] group-focus-visible:outline-3 sm:w-1 ${MARKER_LOOKS[grip]}`}
            style={{ left: percent(marker) }}
          />
        )}
        {isPlaying && (
          <div
            ref={playhead}
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 rounded-full bg-ink ring-3 ring-canvas"
          />
        )}
      </div>
      <span
        aria-hidden
        className={`pointer-events-none absolute top-full mt-3 -translate-x-1/2 text-[1.35rem] leading-none font-medium whitespace-nowrap tabular-nums transition-opacity ${markerSeconds > unlockedSeconds ? 'opacity-60' : ''}`}
        style={{ left: `clamp(1.75rem, ${percent(marker)}, 100% - 2rem)` }}
      >
        {text.preciseSeconds(markerSeconds)}
      </span>
    </div>
  )
}

function unlockedBarsIn(container: HTMLDivElement | null): HTMLElement[] {
  return container ? [...container.querySelectorAll<HTMLElement>('[data-unlocked]')] : []
}

function moveBars(
  bars: HTMLElement[],
  barCount: number,
  spectrum: Uint8Array,
  playPosition: number,
) {
  bars.forEach(({ style }, bar) => {
    const level = levelNearPlayhead(spectrum, Math.abs((bar + 0.5) / barCount - playPosition))

    style.scale = `1 ${1 + LOUDEST_STRETCH * level}`
  })
}

function pointerPosition(event: PointerEvent<HTMLDivElement>): number {
  const { left, width } = event.currentTarget.getBoundingClientRect()

  return (event.clientX - left) / width
}

function percent(share: number): string {
  return `${share * 100}%`
}
