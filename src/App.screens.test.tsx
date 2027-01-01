import { act, render, waitFor } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'
import type { ResultScreen } from './screens/ResultScreen'
import type { RoundPanel } from './screens/RoundPanel'
import type { StartScreen } from './screens/StartScreen'
import { DEFAULT_GAME_OPTIONS } from './storage/gameOptions'

type Shown = {
  firstMenu: ComponentProps<typeof StartScreen>
  menu: ComponentProps<typeof StartScreen>
  round: ComponentProps<typeof RoundPanel>
  result: ComponentProps<typeof ResultScreen>
}

const shown = vi.hoisted((): Partial<Shown> => ({}))
const lookUp = vi.fn<(url: string) => Promise<Response>>()

vi.mock('./screens/StartScreen', () => ({
  StartScreen: (props: Shown['menu']) => {
    shown.menu = props
    shown.firstMenu ??= props
  },
}))
vi.mock('./screens/RoundPanel', () => ({
  RoundPanel: (props: Shown['round']) => void (shown.round = props),
}))
vi.mock('./screens/ResultScreen', () => ({
  ResultScreen: (props: Shown['result']) => void (shown.result = props),
}))

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  delete shown.menu
  delete shown.firstMenu
  delete shown.round
  delete shown.result
  vi.stubGlobal('fetch', lookUp)
  vi.spyOn(console, 'warn').mockReturnValue()
  lookUp.mockReset().mockImplementation(answerLookup)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function answerLookup(url: string): Promise<Response> {
  const ids = new URL(url).searchParams.get('id')?.split(',').map(Number) ?? []

  return Promise.resolve(
    Response.json({
      results: ids.map((trackId) => ({
        trackId,
        previewUrl: 'https://preview.test/song.wav',
        trackViewUrl: 'https://music.apple.com/song',
      })),
    }),
  )
}

async function startFromMenu(isEndless = false) {
  if (isEndless) {
    act(() => shown.menu?.onChangeGameOptions({ length: 'endless' }))
  }

  delete shown.round
  act(() => shown.menu?.onStart('lithuanian'))
  await waitFor(() => expect(shown.round).toBeDefined())
}

function guessSong() {
  act(() => shown.round?.onAction({ type: 'guess', songId: shown.round.round.song.id }))
}

function skipSong() {
  act(() => shown.round?.onAction({ type: 'skip' }))
}

function goOn() {
  act(() => shown.round?.onAction({ type: 'continue' }))
}

function finishGame() {
  guessSong()
  goOn()
  for (let song = 2; song <= 5; song++) {
    skipSong()
    goOn()
  }
}

test('says so when an endless game runs out of songs, and recovers', async () => {
  render(<App />)
  await startFromMenu(true)
  lookUp.mockRejectedValue(new Error('Offline'))

  for (let song = 1; song <= 4; song++) {
    skipSong()
    expect(shown.round?.notice).toBeUndefined()
    goOn()
  }
  skipSong()
  await waitFor(() => expect(shown.round?.notice).toContain('More songs could not be loaded'))

  lookUp.mockImplementation(answerLookup)
  goOn()
  expect(shown.round).toMatchObject({ isLoadingMore: true, notice: undefined })
  await waitFor(() =>
    expect(shown.round).toMatchObject({ isLastRound: false, isLoadingMore: false }),
  )
  expect(shown.round?.notice).toBeUndefined()
})

test('a stuck request of an earlier game does not stop the next one from loading songs', async () => {
  render(<App />)
  await startFromMenu(true)
  lookUp.mockImplementation(() => new Promise(() => undefined))
  for (let song = 1; song <= 3; song++) {
    skipSong()
    goOn()
  }
  expect(shown.round?.isLoadingMore).toBe(true)

  act(() => shown.round?.onQuit())
  lookUp.mockImplementation(answerLookup)
  await startFromMenu()
  expect(shown.round?.isLoadingMore).toBe(false)
  for (let song = 1; song <= 5; song++) {
    skipSong()
    await waitFor(() => expect(shown.round?.isLastRound).toBe(false))
    goOn()
  }
  expect(shown.round?.round.outcome).toBe('playing')
})

test('songs that arrive after an endless game has ended do not change its result', async () => {
  render(<App />)
  await startFromMenu(true)
  let answerLookups = () => undefined as void
  const answered = new Promise<void>((resolve) => (answerLookups = resolve))
  lookUp.mockImplementation((url) => answered.then(() => answerLookup(url)))
  for (let song = 1; song <= 3; song++) {
    skipSong()
    if (song < 3) {
      goOn()
    }
  }
  expect(shown.round?.isLoadingMore).toBe(true)

  act(() => shown.round?.onAction({ type: 'finish' }))
  await act(async () => {
    answerLookups()
    await new Promise((resolve) => setTimeout(resolve, 50))
  })
  expect(shown.result?.game.rounds).toHaveLength(3)
})

test('after a failed request for more songs, only going on asks again', async () => {
  render(<App />)
  await startFromMenu(true)
  lookUp.mockRejectedValue(new Error('Offline'))
  for (let song = 1; song <= 3; song++) {
    skipSong()
    goOn()
  }
  await waitFor(() => expect(shown.round?.isLoadingMore).toBe(false))
  const lookupsBefore = lookUp.mock.calls.length

  act(() => shown.round?.onAction({ type: 'unlock', seconds: 1 }))
  act(() => shown.round?.onAction({ type: 'unlock', seconds: 2 }))
  expect(lookUp).toHaveBeenCalledTimes(lookupsBefore)
  skipSong()
  goOn()
  await waitFor(() => expect(lookUp.mock.calls.length).toBeGreaterThan(lookupsBefore))
})

test('keeps a saved game that could not be restored until the player leaves one', async () => {
  sessionStorage.setItem('songly.session', 'saved')
  render(<App />)
  expect(sessionStorage.getItem('songly.session')).toBe('saved')

  await startFromMenu()
  const wentBack = new Promise((resolve) => addEventListener('popstate', resolve, { once: true }))
  act(() => shown.round?.onQuit())
  expect(sessionStorage.getItem('songly.session')).toBeNull()
  await act(() => wentBack)
})

test('shows hints to new players until they have seen them', async () => {
  const { unmount } = render(<App />)
  await startFromMenu()
  expect(shown.round?.showHints).toBe(true)

  unmount()
  render(<App />)
  await startFromMenu()
  expect(shown.round?.showHints).toBe(true)
  act(() => shown.round?.onHintsSeen?.())
  expect(shown.round?.showHints).toBe(false)
})

test.each([
  ['songly.highScores', { global: 100, lithuanian: 0 }],
  ['songly.heardSongs', { global: [], lithuanian: [1] }],
])('does not show hints to players who already have %s', async (key, saved) => {
  localStorage.setItem(key, JSON.stringify(saved))
  render(<App />)
  await startFromMenu()

  expect(shown.round?.showHints).toBe(false)
})

test.each([
  ['only', ['Foje'], false],
  ['only', ['Foje', 'Antis'], true],
  ['except', ['Foje'], true],
] as const)('with %s %s, hinting the artist is %s', async (rule, names, canHintArtist) => {
  const artists = { ...DEFAULT_GAME_OPTIONS.artists, lithuanian: { rule, names } }
  localStorage.setItem('songly.gameOptions', JSON.stringify({ ...DEFAULT_GAME_OPTIONS, artists }))
  render(<App />)
  await startFromMenu()

  expect(shown.round?.canHintArtist).toBe(canHintArtist)
})

test('tells the menu once which high score was beaten', async () => {
  localStorage.setItem('songly.highScores', JSON.stringify({ global: 0, lithuanian: 1000 }))
  render(<App />)
  expect(shown.menu).toMatchObject({ isReturning: false, previousBest: undefined })

  await startFromMenu()
  finishGame()
  expect(shown.result?.previousHighScore).toBe(1000)
  delete shown.firstMenu
  act(() => shown.result?.onOpenMenu())
  expect(shown.firstMenu).toMatchObject({
    isReturning: true,
    previousBest: { mode: 'lithuanian', score: 1000 },
    highScores: { lithuanian: 10_000 },
  })

  await startFromMenu()
  act(() => shown.round?.onQuit())
  expect(shown.menu).toMatchObject({ isReturning: true, previousBest: undefined })
})

test('settings changed while a game loads do not affect that game', async () => {
  let answerLookups = () => undefined as void
  const answered = new Promise<void>((resolve) => (answerLookups = resolve))
  lookUp.mockImplementation((url) => answered.then(() => answerLookup(url)))
  render(<App />)
  act(() => shown.menu?.onStart('lithuanian'))
  await waitFor(() => expect(lookUp).toHaveBeenCalled())
  const lookups = () => lookUp.mock.calls.filter(([url]) => url.includes('/lookup'))
  const lookupsBefore = lookups()

  act(() => shown.menu?.onChangeSettings({ uniqueArtists: false, increment: 2 }))
  answerLookups()
  await waitFor(() => expect(shown.round).toMatchObject({ increment: 2, isLoading: false }))
  expect(lookups()).toEqual(lookupsBefore)
})

test('prepares no games while artists are being chosen', async () => {
  render(<App />)
  act(() => shown.menu?.onChoosingArtists?.(true))
  vi.useFakeTimers()

  for (const name of ['Foje', 'Antis', 'Jurga']) {
    const artists = {
      global: { rule: 'only' as const, names: [name] },
      lithuanian: { rule: 'only' as const, names: [name] },
    }
    act(() => shown.menu?.onChangeGameOptions({ artists }))
    await act(() => vi.advanceTimersByTimeAsync(3000))
  }
  expect(lookUp).not.toHaveBeenCalled()

  vi.useRealTimers()
  act(() => shown.menu?.onChoosingArtists?.(false))
  await waitFor(() => expect(lookUp).toHaveBeenCalled(), { timeout: 4000 })
})
