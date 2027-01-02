import { useEffect, useState } from 'react'
import type { Player } from '../audio/player'
import type { LoadAudio } from '../audio/previewCache'
import {
  currentRound,
  finishedRounds,
  nextRoundIndex,
  totalPoints,
  type Game,
  type GameAction,
} from '../game/game'
import type { Song } from '../game/song'
import type { Preview } from '../songs/previews'
import { makeSearchable } from '../songs/search'
import { useText } from '../text/text'
import { Button } from '../ui/Button'
import { Header, type HeaderControls } from '../ui/Header'
import { LeaveDialog } from '../ui/LeaveDialog'
import { SetList } from '../ui/SetList'
import { RoundPanel } from './RoundPanel'

export type LeavingTo = 'menu' | 'results'

type GameScreenProps = {
  headerControls: HeaderControls
  game: Game
  catalogue: Song[]
  previews: Map<number, Preview>
  player: Player
  loadAudio: LoadAudio
  increment: number
  isLoading: boolean
  isLoadingMore: boolean
  notice: string | undefined
  showHints: boolean
  canHintArtist: boolean
  leavingTo: LeavingTo | undefined
  onHintsSeen: () => void
  onAction: (action: GameAction) => void
  onNewGame: () => void
  onLeave: (leavingTo: LeavingTo) => void
  onStay: () => void
  onQuit: () => void
}

export function GameScreen({
  headerControls,
  game,
  catalogue,
  previews,
  player,
  loadAudio,
  increment,
  isLoading,
  isLoadingMore,
  notice,
  showHints,
  canHintArtist,
  leavingTo,
  onHintsSeen,
  onAction,
  onNewGame,
  onLeave,
  onStay,
  onQuit,
}: GameScreenProps) {
  const text = useText()
  const [searchableSongs] = useState(() => makeSearchable(catalogue))
  const { isEndless, roundIndex } = game
  const round = currentRound(game)
  const preview = previewOf(round.song, previews)
  const nextIndex = nextRoundIndex(game)
  const nextSong = nextIndex === undefined ? undefined : game.rounds[nextIndex]?.song
  const nextAudioUrl = nextSong && previewOf(nextSong, previews).audioUrl

  useEffect(() => {
    if (nextAudioUrl) {
      loadAudio(nextAudioUrl).catch(() => undefined)
    }
  }, [loadAudio, nextAudioUrl])

  function confirmLeaving() {
    if (leavingTo === 'results' && finishedRounds(game).length > 0) {
      onAction({ type: 'finish' })
    } else {
      onQuit()
    }
  }

  return (
    <>
      <Header {...headerControls} onOpenMenu={() => onLeave('menu')}>
        <span className="font-medium whitespace-nowrap tabular-nums sm:mr-2 sm:text-lg">
          {isEndless && (
            <span aria-hidden className="sm:hidden">
              {text.number(totalPoints(game))}
            </span>
          )}
          <span className={isEndless ? 'max-sm:sr-only' : ''}>
            {text.points(totalPoints(game))}
          </span>
        </span>
        <Button
          look="quiet"
          className="px-2! py-2! whitespace-nowrap sm:px-3!"
          onClick={() => onLeave(isEndless ? 'results' : 'menu')}
        >
          {isEndless ? text.endGame : text.quit}
        </Button>
      </Header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 pt-1 sm:pt-[4.5dvh] sideways:pt-0">
        <SetList game={game} onVisit={(index) => onAction({ type: 'visit', roundIndex: index })} />
        <RoundPanel
          key={roundIndex}
          round={round}
          preview={preview}
          status={game.status}
          total={totalPoints(game)}
          isLastRound={!nextSong}
          isEndless={isEndless}
          isSuddenDeath={game.suddenDeath}
          isLoading={isLoading}
          isLoadingMore={isLoadingMore}
          increment={increment}
          player={player}
          loadAudio={loadAudio}
          songs={searchableSongs}
          notice={notice}
          showHints={showHints}
          canHintArtist={canHintArtist}
          onHintsSeen={onHintsSeen}
          onAction={onAction}
          onNewGame={onNewGame}
          onQuit={onQuit}
        />
      </main>
      {leavingTo && (
        <LeaveDialog
          title={leavingTo === 'results' ? text.endGameQuestion : text.quitQuestion}
          warning={leavingTo === 'results' ? text.endGameWarning : text.quitWarning}
          leaveLabel={leavingTo === 'results' ? text.endGame : text.quit}
          onLeave={confirmLeaving}
          onStay={onStay}
        />
      )}
    </>
  )
}

function previewOf(song: Song, previews: Map<number, Preview>): Preview {
  const preview = previews.get(song.id)

  if (!preview) {
    throw new Error(`${song.title} has no preview`)
  }

  return preview
}
