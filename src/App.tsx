import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPlayer } from './audio/player'
import { createPreviewCache, type LoadAudio } from './audio/previewCache'
import {
  currentRound,
  finishedRounds,
  isOver,
  nextRoundIndex,
  startGame,
  totalPoints,
  updateGame,
  type Game,
  type GameAction,
} from './game/game'
import type { Song } from './game/song'
import { GameScreen, type LeavingTo } from './screens/GameScreen'
import { ResultScreen } from './screens/ResultScreen'
import { StartScreen, type StartProblem } from './screens/StartScreen'
import { useGameHistory } from './screens/useGameHistory'
import { isFiltering, type ArtistFilter } from './songs/artistFilter'
import { MODES, type Mode } from './songs/catalogues'
import { addHeardSong } from './songs/heardSongs'
import { prepareGame, type GameRequest, type PreparedGame } from './songs/prepareGame'
import { NoMatchingSongsError } from './songs/prepareSongs'
import { createUpcomingGame } from './songs/upcomingGame'
import { DEFAULT_GAME_OPTIONS, isGameOptions, type GameOptions } from './storage/gameOptions'
import {
  isHeardSongs,
  isHighScores,
  NO_HEARD_SONGS,
  NO_HIGH_SCORES,
  type HeardSongs,
  type HighScores,
} from './storage/progress'
import { saveSession, type Session } from './storage/savedSession'
import { defaultSettings, isSettings, type Settings } from './storage/settings'
import { useStoredState } from './storage/useStoredState'
import { FULL_VOLUME, isVolume } from './storage/volume'
import { TextContext, TEXTS } from './text/text'
import { glide } from './ui/glide'
import { SettingsPanel } from './ui/SettingsPanel'

const PREPARE_DELAY_MS = 300
const PREPARE_OTHER_MODE_DELAY_MS = 1500
const SONGS_IN_RESERVE = 2

type AppProps = {
  savedSession?: Session
}

export function App({ savedSession }: AppProps) {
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
  const [hasSeenHints, setHasSeenHints] = useStoredState(
    'songly.hasSeenHints',
    hasPlayedBefore(highScores, heardSongs),
    (value) => typeof value === 'boolean',
  )
  const [session, setSession] = useState(savedSession)
  const [leavingTo, setLeavingTo] = useState<LeavingTo>()
  const [isLoading, setIsLoading] = useState(false)
  const [problem, setProblem] = useState<StartProblem>()
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isChoosingArtists, setIsChoosingArtists] = useState(false)
  const [isReturning, setIsReturning] = useState(false)
  const [previousBest, setPreviousBest] = useState<{ mode: Mode; score: number }>()
  const latestStart = useRef(0)
  const { leaveGameEntry, returnToGameEntry } = useGameHistory(session !== undefined, {
    onBack: () =>
      session && ['finished', 'lost'].includes(session.game.status)
        ? openMenu()
        : setLeavingTo('menu'),
    onForward: () => setLeavingTo(undefined),
  })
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
  const text = TEXTS[language]
  const isOnMenu = !session
  const canPrepare = !isLoading && !isChoosingArtists && (!session || isOver(session.game))
  const difficulty = session ? currentRound(session.game).song.difficulty : 'easy'

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.lang = language
  }, [theme, language])

  useEffect(() => player.setVolume(volume), [player, volume])

  useEffect(() => {
    if (session) {
      saveSession(session)
    }
  }, [session])

  const loadMissingSongs = useEffectEvent(async () => {
    if (!session || session.moreSongs || !needsMoreSongs(session.game)) {
      return
    }

    const { id, game, request } = session
    const update = (changes: (current: Session) => Partial<Session>) =>
      setSession((current) => (current?.id === id ? { ...current, ...changes(current) } : current))

    update(() => ({ moreSongs: 'loading' }))

    try {
      const more = await prepareGame(
        { ...request, heardIds: heardSongs[request.mode] },
        game.rounds.map(({ song }) => song),
      )

      update((current) => (current.moreSongs ? addSongs(current, more) : current))
    } catch {
      console.warn('Could not load more songs')
      update(() => ({ moreSongs: 'failed' }))
    }
  })

  useEffect(() => void loadMissingSongs(), [session])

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
    setSettings((current) => ({ ...current, ...changes }))
  }

  function changeGameOptions(changes: Partial<GameOptions>) {
    setGameOptions((current) => ({ ...current, ...changes }))
    setProblem(undefined)
  }

  function rememberSong(song: Song, songMode: Mode, catalogue: Song[]) {
    setHeardSongs((current) => ({
      ...current,
      [songMode]: addHeardSong(current[songMode], song, catalogue),
    }))
  }

  async function startNewGame(chosenMode: Mode) {
    const request = requests[chosenMode]
    const start = ++latestStart.current
    const isWanted = () => start === latestStart.current

    changeSettings({ mode: chosenMode })
    setIsLoading(true)
    setProblem(undefined)

    try {
      const { catalogue, songs, previews } = await upcomingGames[chosenMode].take(request)

      if (!isWanted()) {
        return
      }

      const { suddenDeath } = settings
      const game = startGame(songs, { suddenDeath, isEndless: request.isEndless })

      // Saved before the first song counts as heard, which would mark this player as a returning one.
      setHasSeenHints((hasSeen) => hasSeen)
      rememberSong(currentRound(game).song, chosenMode, catalogue)

      if (!session) {
        setPreviousBest(undefined)
      }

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
      if (isWanted()) {
        setProblem(error instanceof NoMatchingSongsError ? 'noSongs' : 'offline')
      }
    } finally {
      if (isWanted()) {
        setIsLoading(false)
      }
    }
  }

  function openMenu() {
    latestStart.current++
    saveSession(undefined)
    leaveGameEntry()
    glide(() => {
      setSession(undefined)
      setIsReturning(true)
      setIsLoading(false)
      setProblem(undefined)
      setLeavingTo(undefined)
    })
  }

  function stay() {
    setLeavingTo(undefined)
    returnToGameEntry()
  }

  function act({ game: previousGame, request, catalogue }: Session, action: GameAction) {
    const game = updateGame(previousGame, action)

    setSession(
      (current) =>
        current && {
          ...current,
          game: updateGame(current.game, action),
          moreSongs: isRetrying(current, action) ? undefined : current.moreSongs,
        },
    )

    if (game.status === 'playing' && game.roundIndex !== previousGame.roundIndex) {
      rememberSong(currentRound(game).song, request.mode, catalogue)
    }

    if (game.status === 'finished') {
      finish(request, totalPoints(game))
    }
  }

  function finish(request: GameRequest, score: number) {
    const { mode: playedMode } = request
    const previousHighScore = highScores[playedMode]

    setLeavingTo(undefined)
    setSession((current) => current && { ...current, previousHighScore })

    if (isRanked(request) && score > previousHighScore) {
      setPreviousBest((best) => best ?? { mode: playedMode, score: previousHighScore })
      setHighScores((current) => ({
        ...current,
        [playedMode]: Math.max(current[playedMode], score),
      }))
    }
  }

  function showScreen() {
    const headerControls = {
      volume,
      onChangeVolume: (newVolume: number) => setVolume(() => newVolume),
      onOpenSettings: () => setIsSettingsOpen(true),
    }
    const problemText = problem && (problem === 'noSongs' ? text.noMatchingSongs : text.songsFailed)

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
          isReturning={isReturning}
          previousBest={previousBest}
          onChoosingArtists={setIsChoosingArtists}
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
          notice={problemText}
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
        isLoadingMore={session.moreSongs === 'loading'}
        notice={problemText ?? (isOutOfSongs(session) ? text.moreSongsFailed : undefined)}
        showHints={!hasSeenHints}
        canHintArtist={!isOneArtist(session.request.artists)}
        leavingTo={leavingTo}
        onHintsSeen={() => setHasSeenHints(() => true)}
        increment={settings.increment}
        onAction={(action) => act(session, action)}
        onNewGame={() => void startNewGame(session.request.mode)}
        onLeave={setLeavingTo}
        onStay={stay}
        onQuit={openMenu}
      />
    )
  }

  return (
    <TextContext value={text}>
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

function isOneArtist({ rule, names }: ArtistFilter): boolean {
  return rule === 'only' && names.length === 1
}

function hasPlayedBefore(highScores: HighScores, heardSongs: HeardSongs): boolean {
  return MODES.some((mode) => highScores[mode] > 0 || heardSongs[mode].length > 0)
}

function isOutOfSongs({ game, moreSongs }: Session): boolean {
  return moreSongs === 'failed' && nextRoundIndex(game) === undefined
}

function needsMoreSongs(game: Game): boolean {
  return (
    game.isEndless &&
    !isOver(game) &&
    game.rounds.length - finishedRounds(game).length <= SONGS_IN_RESERVE
  )
}

function isRetrying({ moreSongs }: Session, { type }: GameAction): boolean {
  return moreSongs === 'failed' && type === 'continue'
}

function addSongs(session: Session, { songs, previews }: PreparedGame): Session {
  if (isOver(session.game)) {
    return { ...session, moreSongs: undefined }
  }

  return {
    ...session,
    moreSongs: undefined,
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
