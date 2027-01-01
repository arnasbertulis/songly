import { useEffect, useMemo, useRef, useState } from 'react'
import type { Player } from '../audio/player'
import type { LoadAudio } from '../audio/previewCache'
import { usePreviewAudio } from '../audio/usePreviewAudio'
import { measureWaveform } from '../audio/waveform'
import type { GameAction, GameStatus, Round } from '../game/game'
import {
  FIRST_UNLOCK_SECONDS,
  PREVIEW_SECONDS,
  pointsForCorrectGuess,
  roundToHundredth,
} from '../game/scoring'
import type { Song } from '../game/song'
import { normalise } from '../songs/normalise'
import { isPerformedBy } from '../songs/performers'
import type { Preview } from '../songs/previews'
import type { SearchableSong } from '../songs/search'
import { useText } from '../text/text'
import { LeaveDialog } from '../ui/LeaveDialog'
import { SearchBox } from '../ui/SearchBox'
import { usePressPause } from '../ui/usePressPause'
import { Waveform } from '../ui/Waveform'
import { AnswerCard } from './AnswerCard'
import { RoundButtons } from './RoundButtons'
import { RoundMessages } from './RoundMessages'
import { useGameKeys } from './useGameKeys'

const BARS_ON_PHONES = 60
const BARS_ON_COMPUTERS = 88

type RoundPanelProps = {
  round: Round
  preview: Preview
  status: GameStatus
  total: number
  isLastRound: boolean
  isEndless: boolean
  isSuddenDeath: boolean
  isLoading: boolean
  isLoadingMore: boolean
  increment: number
  player: Player
  loadAudio: LoadAudio
  songs: SearchableSong[]
  onAction: (action: GameAction) => void
  onNewGame: () => void
  onQuit: () => void
  notice?: string
  showHints?: boolean
  onHintsSeen?: () => void
  canHintArtist?: boolean
}

type WrongGuess = { song: Song; pointsLost: number; isRepeated: boolean }

export function RoundPanel({
  round,
  preview,
  status,
  total,
  isLastRound,
  isEndless,
  isSuddenDeath,
  isLoading,
  isLoadingMore,
  increment,
  player,
  loadAudio,
  songs,
  onAction,
  onNewGame,
  onQuit,
  notice,
  showHints = false,
  onHintsSeen,
  canHintArtist = true,
}: RoundPanelProps) {
  const text = useText()
  const { preview: loaded, retry } = usePreviewAudio(loadAudio, preview.audioUrl)
  const audio = loaded.status === 'ready' ? loaded.audio : undefined
  const searchInput = useRef<HTMLInputElement>(null)
  const [chosenSeconds, setChosenSeconds] = useState<number>()
  const [isPlaying, setIsPlaying] = useState(false)
  const [wrongGuess, setWrongGuess] = useState<WrongGuess>()
  const [isShaking, setIsShaking] = useState(false)
  const [barCount] = useState(barsThatFit)
  const [isGivingUp, setIsGivingUp] = useState(false)
  const [hasListened, setHasListened] = useState(round.unlockedSeconds > FIRST_UNLOCK_SECONDS)
  const [reservesHint] = useState(showHints)
  const { isPaused, pause } = usePressPause()

  const { unlockedSeconds } = round
  const markerSeconds = chosenSeconds ?? unlockedSeconds
  const isAhead = markerSeconds > unlockedSeconds
  const isBehind = markerSeconds < unlockedSeconds
  const wrongGuessCount = round.wrongGuessIds.length
  const nextSeconds = Math.min(roundToHundredth(unlockedSeconds + increment), PREVIEW_SECONDS)
  const worthUnlocked = pointsForCorrectGuess(unlockedSeconds, wrongGuessCount)
  const worth = isAhead ? pointsForCorrectGuess(markerSeconds, wrongGuessCount) : worthUnlocked
  const heights = useMemo(
    () =>
      audio
        ? measureWaveform(audio.getChannelData(0), audio.sampleRate, barCount)
        : Array.from({ length: barCount }, () => 0),
    [audio, barCount],
  )

  useEffect(() => () => player.stop(), [player])

  useGameKeys(searchInput, togglePlaying)

  function listen(from: number, to: number) {
    if (audio) {
      setChosenSeconds(undefined)
      setIsPlaying(true)
      setHasListened(true)
      player.play(audio, from < audio.duration ? from : 0, to, () => setIsPlaying(false))
    }
  }

  function playToMarker() {
    if (isAhead) {
      onAction({ type: 'unlock', seconds: markerSeconds })
    }

    listen(isBehind ? markerSeconds : 0, Math.max(markerSeconds, unlockedSeconds))
  }

  function unlockMore() {
    onAction({ type: 'unlock', seconds: nextSeconds })
    listen(0, nextSeconds)
  }

  function stop() {
    player.stop()
    setIsPlaying(false)
  }

  function togglePlaying() {
    if (isPlaying) {
      stop()
    } else if (audio) {
      playToMarker()
    }
  }

  function guess(song: Song) {
    if (song.id === round.song.id) {
      stop()
    } else {
      setWrongGuess({
        song,
        pointsLost: worthUnlocked - pointsForCorrectGuess(unlockedSeconds, wrongGuessCount + 1),
        isRepeated: round.wrongGuessIds.includes(song.id),
      })
      setIsShaking(true)
    }

    pause()
    finishHints()
    onAction({ type: 'guess', songId: song.id })
  }

  function skip() {
    setIsGivingUp(false)
    stop()
    finishHints()
    onAction({ type: 'skip' })
  }

  function finishHints() {
    if (showHints) {
      onHintsSeen?.()
    }
  }

  function playLabel(): string {
    if (isAhead) {
      return text.playUntil(markerSeconds)
    }

    return isBehind ? text.playFrom(markerSeconds) : text.play
  }

  function nextLabel(): string {
    if (status === 'lost') {
      return isLoading ? text.loadingSongs : text.newGame
    }

    if (!isLastRound) {
      return text.nextSong
    }

    if (!isEndless) {
      return text.seeScore
    }

    return isLoadingMore ? text.loadingSongs : text.tryAgain
  }

  function otherLabel(): string | undefined {
    if (status === 'lost') {
      return text.menu
    }

    return isEndless ? text.endGame : undefined
  }

  function wrongGuessMessage({ song, pointsLost, isRepeated }: WrongGuess): string {
    if (isRepeated) {
      return text.repeatedGuess(song.title)
    }

    return canHintArtist && haveSamePerformer(song, round.song)
      ? text.rightArtist(pointsLost)
      : text.wrongGuess(song.title, pointsLost)
  }

  function hint(): string | undefined {
    if (!showHints || isAhead) {
      return undefined
    }

    return hasListened ? text.guessHint : text.firstPlayHint(unlockedSeconds)
  }

  return (
    <>
      <p
        className={`pt-[clamp(2.5rem,20dvh-6.225rem,6.275rem)] text-center text-[4rem] leading-[0.8] font-semibold tracking-[-0.02em] tabular-nums transition-opacity max-sm:in-searching:hidden sm:text-7xl sm:leading-[0.8] sideways:pt-[max(0.5rem,20dvh-4rem)] sideways:text-5xl sideways:in-searching:hidden ${isAhead ? 'opacity-60' : ''}`}
      >
        <span aria-hidden>{text.number(worth)}</span>
        <span className="sr-only">
          {isAhead ? text.worthAfterPlaying(worth) : text.worthNow(worth)}
        </span>
      </p>
      <div className={isPaused ? 'pointer-events-none' : ''}>
        <Waveform
          heights={heights}
          unlockedSeconds={unlockedSeconds}
          markerSeconds={markerSeconds}
          isPlaying={isPlaying}
          isLocked={!audio}
          playPosition={player.position}
          readSpectrum={player.readSpectrum}
          onMoveMarker={setChosenSeconds}
        />
      </div>
      <div className="mx-auto w-full max-w-220 sideways:flex sideways:items-center sideways:gap-4">
        <div
          className={`mx-auto mt-7 w-[calc(100%-2rem)] max-w-95 text-lg max-sm:in-searching:mt-2 max-sm:in-searching:w-full max-[20rem]:w-full max-[20rem]:text-base sideways:mt-3 sideways:max-w-none sideways:flex-1 ${isShaking ? 'animate-shake' : ''}`}
          onAnimationEnd={() => setIsShaking(false)}
        >
          <SearchBox
            inputRef={searchInput}
            songs={songs}
            wrongGuessIds={round.wrongGuessIds}
            onGuess={guess}
            onDismiss={pause}
          />
        </div>
        <RoundButtons
          increment={increment}
          unlockCost={worthUnlocked - pointsForCorrectGuess(nextSeconds, wrongGuessCount)}
          canUnlock={audio !== undefined && unlockedSeconds < PREVIEW_SECONDS}
          canPlay={audio !== undefined}
          isPlaying={isPlaying}
          isPaused={isPaused}
          playLabel={playLabel()}
          skipLabel={isSuddenDeath ? text.giveUp : text.skip}
          onUnlock={unlockMore}
          onTogglePlaying={togglePlaying}
          onSkip={isSuddenDeath ? () => setIsGivingUp(true) : skip}
        />
      </div>
      <RoundMessages
        wrongGuess={wrongGuess && wrongGuessMessage(wrongGuess)}
        hint={hint()}
        reservesHint={reservesHint}
        audioStatus={loaded.status}
        onRetry={retry}
      />
      {isGivingUp && (
        <LeaveDialog
          title={text.giveUpQuestion}
          warning={text.quitWarning}
          leaveLabel={text.giveUp}
          onLeave={skip}
          onStay={() => setIsGivingUp(false)}
        />
      )}
      {round.outcome !== 'playing' && (
        <AnswerCard
          round={round}
          isLost={status === 'lost'}
          total={total}
          isLoading={isLoading || (status !== 'lost' && isLastRound && isLoadingMore)}
          notice={notice}
          audio={audio}
          player={player}
          storeUrl={preview.storeUrl}
          nextLabel={nextLabel()}
          onNext={status === 'lost' ? onNewGame : () => onAction({ type: 'continue' })}
          otherLabel={otherLabel()}
          onOther={status === 'lost' ? onQuit : () => onAction({ type: 'finish' })}
        />
      )}
    </>
  )
}

function haveSamePerformer(guess: Song, answer: Song): boolean {
  return isPerformedBy(guess, new Set(answer.performers.map(normalise)))
}

function barsThatFit(): number {
  return matchMedia('(min-width: 40rem)').matches ? BARS_ON_COMPUTERS : BARS_ON_PHONES
}
