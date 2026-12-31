import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Player } from '../audio/player'
import type { Round } from '../game/game'
import { PREVIEW_SECONDS } from '../game/scoring'
import { useText } from '../text/text'
import { Button } from '../ui/Button'
import { Cover } from '../ui/Cover'
import { CountUp } from '../ui/CountUp'
import { PlayIcon, StopIcon } from '../ui/icons'
import { Modal } from '../ui/Modal'

const DOUBLE_CLICK_MS = 500

type AnswerCardProps = {
  round: Round
  isLost: boolean
  total: number
  isLoading: boolean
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
  const [isPlaying, setIsPlaying] = useState(true)
  const [canContinue, setCanContinue] = useState(false)
  const { song, outcome, points, unlockedSeconds } = round

  useEffect(() => nextButton.current?.focus(), [])

  useEffect(() => {
    const timer = setTimeout(() => setCanContinue(true), DOUBLE_CLICK_MS)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (audio) {
      player.play(audio, unlockedSeconds, PREVIEW_SECONDS, () => setIsPlaying(false))
    }

    return () => player.stop()
  }, [audio, player, unlockedSeconds])

  function togglePlaying() {
    if (isPlaying) {
      player.stop()
    } else if (audio) {
      player.play(audio, 0, PREVIEW_SECONDS, () => setIsPlaying(false))
    }

    setIsPlaying(!isPlaying)
  }

  return (
    <Modal label={song.title} onClose={isLost ? onOther : onNext}>
      <div className="relative mx-auto">
        <Cover song={song} size={600} className="size-56 shorter:size-36 rounded-3xl bg-line" />
        <Button
          aria-label={isPlaying ? text.stop : text.play}
          className="absolute -right-4 -bottom-4 grid size-14 place-items-center p-0!"
          disabled={!audio}
          onClick={togglePlaying}
        >
          {isPlaying ? <StopIcon /> : <PlayIcon />}
        </Button>
      </div>
      <div className="text-center">
        <h2 className="line-clamp-2 text-2xl leading-tight font-medium">{song.title}</h2>
        <p className="truncate text-soft">{song.artist}</p>
      </div>
      <div className="text-center">
        {outcome === 'guessed' ? (
          <p className="text-6xl leading-none font-semibold tracking-tight tabular-nums">
            <CountUp value={points} />
          </p>
        ) : (
          <p className="text-3xl font-medium">{isLost ? text.lost : text.skipped}</p>
        )}
        {isLost && <p className="mt-1 text-xl font-medium tabular-nums">{text.points(total)}</p>}
        {song.streams && <p className="mt-2 text-soft">{text.streams(song.streams)}</p>}
      </div>
      <div className="grid gap-4">
        <div className="flex gap-3">
          <Button
            ref={nextButton}
            look="main"
            className="flex-1 py-4!"
            disabled={isLoading}
            aria-disabled={!canContinue}
            onKeyDown={ignoreHeldKey}
            onClick={canContinue ? onNext : undefined}
          >
            {nextLabel}
          </Button>
          {otherLabel && (
            <Button
              className="py-4!"
              aria-disabled={!canContinue}
              onClick={canContinue ? onOther : undefined}
            >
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

function ignoreHeldKey(event: KeyboardEvent) {
  if (event.repeat) {
    event.preventDefault()
  }
}
