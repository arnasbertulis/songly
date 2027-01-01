import { useEffect, useMemo, useRef, useState } from 'react'
import type { Player } from '../audio/player'
import type { LoadAudio } from '../audio/previewCache'
import { usePreviewAudio } from '../audio/usePreviewAudio'
import { measureWaveform } from '../audio/waveform'
import type { GameAction, GameStatus, Round } from '../game/game'
import {
  PREVIEW_SECONDS,
  WRONG_GUESS_PENALTY,
  pointsForCorrectGuess,
  roundToHundredth,
} from '../game/scoring'
import type { Song } from '../game/song'
import type { Preview } from '../songs/previews'
import type { SearchableSong } from '../songs/search'
import { useText } from '../text/text'
import { Button } from '../ui/Button'
import { LeaveDialog } from '../ui/LeaveDialog'
import { SearchBox } from '../ui/SearchBox'
import { Waveform } from '../ui/Waveform'
import { AnswerCard } from './AnswerCard'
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

type WrongGuess = { title: string; isRepeated: boolean }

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

  const { unlockedSeconds } = round
  const markerSeconds = chosenSeconds ?? unlockedSeconds
  const isAhead = markerSeconds > unlockedSeconds
  const isBehind = markerSeconds < unlockedSeconds
  const worth = pointsForCorrectGuess(
    Math.max(markerSeconds, unlockedSeconds),
    round.wrongGuessIds.length,
  )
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
      player.play(audio, from, to, () => setIsPlaying(false))
    }
  }

  function playToMarker() {
    if (isAhead) {
      onAction({ type: 'unlock', seconds: markerSeconds })
    }

    listen(isBehind ? markerSeconds : 0, Math.max(markerSeconds, unlockedSeconds))
  }

  function unlockMore() {
    const newSeconds = Math.min(roundToHundredth(unlockedSeconds + increment), PREVIEW_SECONDS)

    onAction({ type: 'unlock', seconds: newSeconds })
    listen(0, newSeconds)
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
      setWrongGuess({ title: song.title, isRepeated: round.wrongGuessIds.includes(song.id) })
      setIsShaking(true)
    }

    onAction({ type: 'guess', songId: song.id })
  }

  function skip() {
    setIsGivingUp(false)
    stop()
    onAction({ type: 'skip' })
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

  function wrongGuessMessage({ title, isRepeated }: WrongGuess): string {
    return isRepeated ? text.repeatedGuess(title) : text.wrongGuess(title, WRONG_GUESS_PENALTY)
  }

  return (
    <>
      <p
        className={`pt-[clamp(2.5rem,20dvh-6.225rem,6.275rem)] text-center text-[4rem] leading-[0.8] font-semibold tracking-[-0.02em] tabular-nums transition-opacity max-sm:in-searching:hidden sm:text-7xl sm:leading-[0.8] ${isAhead ? 'opacity-60' : ''}`}
      >
        <span aria-hidden>{text.number(worth)}</span>
        <span className="sr-only">
          {isAhead ? text.worthAfterPlaying(worth) : text.worthNow(worth)}
        </span>
      </p>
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
      <div
        className={`mx-auto mt-7 w-[calc(100%-2rem)] max-w-95 text-lg max-sm:in-searching:mt-2 max-sm:in-searching:w-full ${isShaking ? 'animate-shake' : ''}`}
        onAnimationEnd={() => setIsShaking(false)}
      >
        <SearchBox
          inputRef={searchInput}
          songs={songs}
          wrongGuessIds={round.wrongGuessIds}
          onGuess={guess}
        />
      </div>
      <div className="mx-auto mt-6 grid w-full max-w-120 grid-cols-[1fr_auto_1fr] items-center gap-3 text-lg transition-[opacity,visibility] delay-300 duration-200 in-searching:invisible in-searching:opacity-0 in-searching:delay-0 sm:gap-4">
        <Button
          look="word"
          className="min-h-11 justify-self-end px-3! py-0! whitespace-nowrap tabular-nums sm:px-4!"
          disabled={!audio || unlockedSeconds === PREVIEW_SECONDS}
          onClick={unlockMore}
        >
          +{text.seconds(increment)}
        </Button>
        <Button
          look="main"
          className="relative h-10 w-26 px-0! py-0! after:absolute after:inset-x-0 after:-inset-y-0.5 sm:w-28"
          aria-label={isPlaying ? text.stop : playLabel()}
          disabled={!audio}
          onClick={togglePlaying}
        >
          {isPlaying ? text.stop : text.play}
        </Button>
        <Button
          look="quiet"
          className="min-h-11 justify-self-start px-3! py-0! whitespace-nowrap sm:px-4!"
          onClick={isSuddenDeath ? () => setIsGivingUp(true) : skip}
        >
          {isSuddenDeath ? text.giveUp : text.skip}
        </Button>
      </div>
      <div role="status" className="mt-3 min-h-7 text-center text-lg in-searching:opacity-0">
        {wrongGuess && wrongGuessMessage(wrongGuess)}
        {loaded.status === 'loading' && !wrongGuess && text.loadingAudio}
        {loaded.status === 'failed' && (
          <>
            {text.audioFailed}{' '}
            <button type="button" className="font-medium underline" onClick={retry}>
              {text.tryAgain}
            </button>
          </>
        )}
      </div>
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
          isLoading={isLoading || (isLastRound && isLoadingMore)}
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

function barsThatFit(): number {
  return matchMedia('(min-width: 40rem)').matches ? BARS_ON_COMPUTERS : BARS_ON_PHONES
}
