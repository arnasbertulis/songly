import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { Player } from '../audio/player'
import type { Round } from '../game/game'
import { PREVIEW_SECONDS } from '../game/scoring'
import { useText } from '../text/text'
import { Button } from '../ui/Button'
import { Cover } from '../ui/Cover'
import { CountUp } from '../ui/CountUp'
import { PlayIcon, StopIcon } from '../ui/icons'
import { Modal } from '../ui/Modal'
import { usePressPause } from '../ui/usePressPause'

type AnswerCardProps = {
  round: Round
  isLost: boolean
  total: number
  isLoading: boolean
  notice: string | undefined
  audio: AudioBuffer | undefined
  player: Player
  storeUrl: string
  nextLabel: string
  onNext: () => void
  otherLabel: string | undefined
  onOther: () => void
}

export function AnswerCard({
  round,
  isLost,
  total,
  isLoading,
  notice,
  audio,
  player,
  storeUrl,
  nextLabel,
  onNext,
  otherLabel,
  onOther,
}: AnswerCardProps) {
  const text = useText()
  const nextButton = useRef<HTMLButtonElement>(null)
  const artistId = useId()
  const resultId = useId()
  const [playsAtOnce] = useState(canPlayAtOnce)
  const [isStopped, setIsStopped] = useState(!playsAtOnce)
  const { isPaused } = usePressPause()
  const isPlaying = audio !== undefined && !isStopped
  const { song, outcome, points, unlockedSeconds, wrongGuessIds } = round

  useEffect(() => nextButton.current?.focus({ preventScroll: true }), [])

  useEffect(() => {
    if (audio && playsAtOnce) {
      player.play(audio, unlockedSeconds, PREVIEW_SECONDS, () => setIsStopped(true))
    }

    return () => player.stop()
  }, [audio, player, playsAtOnce, unlockedSeconds])

  function togglePlaying() {
    if (isPlaying) {
      player.stop()
    } else if (audio) {
      player.play(audio, 0, PREVIEW_SECONDS, () => setIsStopped(true))
    }

    setIsStopped(isPlaying)
  }

  return (
    <Modal
      label={song.title}
      describedBy={`${artistId} ${resultId}`}
      onClose={isLost ? onOther : onNext}
    >
      <div className="flex flex-col gap-6 sideways:flex-row sideways:items-center sideways:gap-4">
        <div className="relative mx-auto sideways:mx-0 sideways:mr-3">
          <Cover
            song={song}
            size={600}
            className="size-56 shorter:size-36 rounded-3xl sideways:size-24 bg-line"
          />
          <Button
            aria-label={isPlaying ? text.stop : text.play}
            className="absolute -right-4 -bottom-4 grid size-14 sideways:size-11 place-items-center p-0!"
            disabled={!audio}
            onClick={togglePlaying}
          >
            {isPlaying ? <StopIcon /> : <PlayIcon />}
          </Button>
        </div>
        <div className="grid min-w-0 gap-6 text-center sideways:flex-1 sideways:gap-2">
          <div>
            <h2 className="line-clamp-2 text-2xl leading-tight font-medium">{song.title}</h2>
            <p id={artistId} className="truncate text-soft">
              {song.artist}
            </p>
          </div>
          <div id={resultId}>
            {outcome === 'guessed' ? (
              <p className="text-6xl leading-none font-semibold tracking-tight tabular-nums sideways:text-4xl sideways:leading-none">
                <CountUp value={points} />
              </p>
            ) : (
              <p className="text-3xl font-medium">{isLost ? text.lost : text.skipped}</p>
            )}
            {isLost && (
              <p className="mt-1 text-xl font-medium tabular-nums">{text.points(total)}</p>
            )}
            <div className="mt-2 text-soft sideways:mt-1 sideways:text-sm">
              {outcome === 'guessed' && (
                <p>{text.howItWasGuessed(unlockedSeconds, wrongGuessIds.length)}</p>
              )}
              {song.streams && <p>{text.streams(song.streams)}</p>}
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-4 sideways:gap-3">
        {notice && (
          <p role="alert" className="text-center">
            {notice}
          </p>
        )}
        <div className={`flex gap-3 ${isPaused ? 'pointer-events-none' : ''}`}>
          <Button
            ref={nextButton}
            look="main"
            className="flex-1 py-4! sideways:py-3!"
            aria-disabled={isLoading}
            onKeyDown={ignoreHeldKey}
            onClick={isPaused || isLoading ? undefined : onNext}
          >
            {nextLabel}
          </Button>
          {otherLabel && (
            <Button className="py-4! sideways:py-3!" onClick={isPaused ? undefined : onOther}>
              {otherLabel}
            </Button>
          )}
        </div>
        <a
          href={storeUrl}
          target="_blank"
          rel="noreferrer"
          className="mx-auto text-base text-soft underline underline-offset-4 hover:text-ink"
        >
          {text.listen}
        </a>
      </div>
    </Modal>
  )
}

/** Browsers block sound until the first press, for example after a reload with this card open. */
function canPlayAtOnce(): boolean {
  return navigator.userActivation?.hasBeenActive ?? true
}

function ignoreHeldKey(event: KeyboardEvent) {
  if (event.repeat) {
    event.preventDefault()
  }
}
