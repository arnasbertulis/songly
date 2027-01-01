import { totalPoints, type Game } from '../game/game'
import { MAX_SONG_POINTS } from '../game/scoring'
import { SONGS_PER_GAME } from '../songs/pickSongs'
import { useText } from '../text/text'
import { Button } from '../ui/Button'
import { Cover } from '../ui/Cover'
import { Header, type HeaderControls } from '../ui/Header'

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
}: ResultScreenProps) {
  const text = useText()
  const total = totalPoints(game)
  const guessedCount = game.rounds.filter(({ outcome }) => outcome === 'guessed').length

  function comment(): string {
    if (game.isEndless) {
      return text.guessedCount(guessedCount, game.rounds.length)
    }

    if (!isRanked) {
      return text.unrankedGame
    }

    return total > previousHighScore ? text.newHighScore : text.highScoreToBeat(previousHighScore)
  }

  return (
    <>
      <Header {...headerControls} onOpenMenu={onOpenMenu} />
      <main className="mx-auto grid w-full max-w-2xl flex-1 grid-cols-1 content-center gap-8 px-5 pt-2 pb-10 short:gap-4 short:pt-0 short:pb-4">
        <div className="order-first animate-pop text-center">
          <h1 className="text-lg text-soft sm:text-xl">{text.finalScore}</h1>
          <p className="text-7xl font-semibold tracking-tight tabular-nums sm:text-8xl short:text-6xl">
            {text.number(total)}
          </p>
          <p className="mt-2 text-lg sm:text-xl short:mt-1">{comment()}</p>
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
                <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
                  <div
                    className="waiting-bar h-full rounded-full"
                    style={{ width: `${(points / MAX_SONG_POINTS) * 100}%` }}
                  />
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div
          className={`flex flex-wrap justify-center gap-3 text-lg ${game.rounds.length > SONGS_PER_GAME ? 'order-first' : ''}`}
        >
          <Button look="main" disabled={isLoading} onClick={onNewGame}>
            {isLoading ? text.loadingSongs : text.newGame}
          </Button>
          <Button onClick={onOpenMenu}>{text.menu}</Button>
        </div>
      </main>
    </>
  )
}
