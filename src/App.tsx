import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { createPlayer } from './audio/player'
import { createPreviewCache, type LoadAudio } from './audio/previewCache'
import {
  currentRound,
  finishedRounds,
  isOver,
  startGame,
  totalPoints,
  updateGame,
  type Game,
  type GameAction,
} from './game/game'
import type { Song } from './game/song'
import { GameScreen } from './screens/GameScreen'
import { ResultScreen } from './screens/ResultScreen'
import { StartScreen, type StartProblem } from './screens/StartScreen'
import { isFiltering } from './songs/artistFilter'
import { MODES, type Mode } from './songs/catalogues'
import { addHeardSong } from './songs/heardSongs'
import { prepareGame, type GameRequest, type PreparedGame } from './songs/prepareGame'
import { NoMatchingSongsError } from './songs/prepareSongs'
import type { Preview } from './songs/previews'
import { createUpcomingGame } from './songs/upcomingGame'
import { DEFAULT_GAME_OPTIONS, isGameOptions, type GameOptions } from './storage/gameOptions'
import { isHeardSongs, isHighScores, NO_HEARD_SONGS, NO_HIGH_SCORES } from './storage/progress'
import { defaultSettings, isSettings, type Settings } from './storage/settings'
import { useStoredState } from './storage/useStoredState'
import { FULL_VOLUME, isVolume } from './storage/volume'
import { TextContext, TEXTS } from './text/text'
import { glide } from './ui/glide'
import { SettingsPanel } from './ui/SettingsPanel'

const PREPARE_DELAY_MS = 300
const PREPARE_OTHER_MODE_DELAY_MS = 1500
const SONGS_IN_RESERVE = 2

type Session = {
  id: number
  game: Game
  request: GameRequest
  catalogue: Song[]
  previews: Map<number, Preview>
  previousHighScore: number
}

export function App() {
  const [player] = useState(createPlayer)
  const [loadAudio] = useState(() => createPreviewCache(player.load))
  const [upcomingGames] = useState(() => {
    const createUpcoming = () =>
      createUpcomingGame(async (request: GameRequest) => {
        const prepared = await prepareGame(request)
        loadFirstPreview(prepared, loadAudio)
        return prepared
      })

    return { global: createUpcoming(), lithuanian: createUpcoming() }
  })
  const [settings, setSettings] = useStoredState('songly.settings', defaultSettings(), isSettings)
  const [highScores, setHighScores] = useStoredState(
    'songly.highScores',
    NO_HIGH_SCORES,
    isHighScores,
  )
  const [heardSongs, setHeardSongs] = useStoredState(
    'songly.heardSongs',
    NO_HEARD_SONGS,
    isHeardSongs,
  )
  const [gameOptions, setGameOptions] = useStoredState(
    'songly.gameOptions',
    DEFAULT_GAME_OPTIONS,
    isGameOptions,
  )
  const [volume, setVolume] = useStoredState('songly.volume', FULL_VOLUME, isVolume)
  const [session, setSession] = useState<Session>()
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [problem, setProblem] = useState<StartProblem>()
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const { theme, language, mode, uniqueArtists } = settings
  const requests = useMemo(() => {
    const requestFor = (requestedMode: Mode): GameRequest => ({
      mode: requestedMode,
      isEndless: gameOptions.length === 'endless',
      endlessDifficulties: gameOptions.endlessDifficulties,
      artists: gameOptions.artists[requestedMode],
      uniqueArtists,
      heardIds: heardSongs[requestedMode],
    })

    return { global: requestFor('global'), lithuanian: requestFor('lithuanian') }
  }, [gameOptions, uniqueArtists, heardSongs])
  const isOnMenu = !session
  const canPrepare = !isLoading && (!session || isOver(session.game))
  const difficulty = session ? currentRound(session.game).song.difficulty : 'easy'

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.lang = language
  }, [theme, language])

  useEffect(() => player.setVolume(volume), [player, volume])

  useEffect(() => {
    addEventListener('click', player.wake)
    addEventListener('keydown', player.wake)

    return () => {
      removeEventListener('click', player.wake)
      removeEventListener('keydown', player.wake)
    }
  }, [player])

  useEffect(() => {
    if (!canPrepare) {
      return
    }

    const prepareAfter = (delay: number, nextMode: Mode) =>
      setTimeout(
        () => void upcomingGames[nextMode].prepare(requests[nextMode]).catch(() => undefined),
        delay,
      )
    const otherModes = isOnMenu ? MODES.filter((other) => other !== mode) : []
    const timers = [
      prepareAfter(PREPARE_DELAY_MS, mode),
      ...otherModes.map((other) => prepareAfter(PREPARE_OTHER_MODE_DELAY_MS, other)),
    ]

    return () => timers.forEach(clearTimeout)
  }, [canPrepare, isOnMenu, mode, requests, upcomingGames])

  function changeSettings(changes: Partial<Settings>) {
    setSettings({ ...settings, ...changes })
  }

  function changeGameOptions(changes: Partial<GameOptions>) {
    setGameOptions({ ...gameOptions, ...changes })
  }

  function rememberSong(song: Song, songMode: Mode, catalogue: Song[]) {
    setHeardSongs({
      ...heardSongs,
      [songMode]: addHeardSong(heardSongs[songMode], song, catalogue),
    })
  }

  async function startNewGame(chosenMode: Mode) {
    const request = requests[chosenMode]

    changeSettings({ mode: chosenMode })
    setIsLoading(true)
    setProblem(undefined)

    try {
      const { catalogue, songs, previews } = await upcomingGames[chosenMode].take(request)
      const { suddenDeath } = settings
      const game = startGame(songs, { suddenDeath, isEndless: request.isEndless })

      rememberSong(currentRound(game).song, chosenMode, catalogue)
      glide(() =>
        setSession({
          id: Date.now(),
          game,
          request,
          catalogue,
          previews,
          previousHighScore: highScores[chosenMode],
        }),
      )
    } catch (error) {
      setProblem(error instanceof NoMatchingSongsError ? 'noSongs' : 'offline')
      setSession(undefined)
    } finally {
      setIsLoading(false)
    }
  }

  async function loadMoreSongs({ id, game, request: previousRequest }: Session) {
    setIsLoadingMore(true)

    try {
      const more = await prepareGame(
        { ...previousRequest, heardIds: heardSongs[previousRequest.mode] },
        game.rounds.map(({ song }) => song),
      )

      setSession((current) => (current?.id === id ? addSongs(current, more) : current))
    } catch {
      console.warn('Could not load more songs')
    } finally {
      setIsLoadingMore(false)
    }
  }

  function act(activeSession: Session, action: GameAction) {
    const { game: previousGame, request: activeRequest, catalogue } = activeSession
    const game = updateGame(previousGame, action)

    setSession((current) => current && { ...current, game: updateGame(current.game, action) })

    if (game.status === 'playing' && game.roundIndex !== previousGame.roundIndex) {
      rememberSong(currentRound(game).song, activeRequest.mode, catalogue)
    }

    if (needsMoreSongs(game) && !isLoadingMore) {
      void loadMoreSongs({ ...activeSession, game })
    }

    if (
      game.status === 'finished' &&
      isRanked(activeRequest) &&
      totalPoints(game) > highScores[activeRequest.mode]
    ) {
      setHighScores({ ...highScores, [activeRequest.mode]: totalPoints(game) })
    }
  }

  function showScreen() {
    const headerControls = {
      volume,
      onChangeVolume: setVolume,
      onOpenSettings: () => setIsSettingsOpen(true),
    }
    const openMenu = () => glide(() => setSession(undefined))

    if (!session) {
      return (
        <StartScreen
          isLoading={isLoading}
          headerControls={headerControls}
          settings={settings}
          highScores={highScores}
          problem={problem}
          gameOptions={gameOptions}
          onChangeGameOptions={changeGameOptions}
          onChangeSettings={changeSettings}
          onStart={(chosenMode) => void startNewGame(chosenMode)}
        />
      )
    }

    if (session.game.status === 'finished') {
      return (
        <ResultScreen
          isLoading={isLoading}
          headerControls={headerControls}
          game={session.game}
          previousHighScore={session.previousHighScore}
          isRanked={isRanked(session.request)}
          onNewGame={() => void startNewGame(session.request.mode)}
          onOpenMenu={openMenu}
        />
      )
    }

    return (
      <GameScreen
        isLoading={isLoading}
        headerControls={headerControls}
        key={session.id}
        game={session.game}
        catalogue={session.catalogue}
        previews={session.previews}
        player={player}
        loadAudio={loadAudio}
        isLoadingMore={isLoadingMore}
        increment={settings.increment}
        onAction={(action) => act(session, action)}
        onNewGame={() => void startNewGame(session.request.mode)}
        onQuit={openMenu}
      />
    )
  }

  return (
    <TextContext value={TEXTS[language]}>
      <div data-accent={difficulty} className="flex min-h-dvh flex-col">
        {showScreen()}
        {isSettingsOpen && (
          <SettingsPanel
            settings={settings}
            onChange={changeSettings}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}
      </div>
    </TextContext>
  )
}

function isRanked({ isEndless, artists }: GameRequest): boolean {
  return !isEndless && !isFiltering(artists)
}

function needsMoreSongs(game: Game): boolean {
  return (
    game.isEndless &&
    !isOver(game) &&
    game.rounds.length - finishedRounds(game).length <= SONGS_IN_RESERVE
  )
}

function addSongs(session: Session, { songs, previews }: PreparedGame): Session {
  return {
    ...session,
    game: updateGame(session.game, { type: 'extend', songs }),
    previews: new Map([...session.previews, ...previews]),
  }
}

function loadFirstPreview({ songs, previews }: PreparedGame, loadAudio: LoadAudio) {
  const preview = songs[0] && previews.get(songs[0].id)

  if (preview) {
    loadAudio(preview.audioUrl).catch(() => undefined)
  }
}
