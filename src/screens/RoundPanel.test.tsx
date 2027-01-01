import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useReducer, type ComponentProps } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Player } from '../audio/player'
import { currentRound, startGame, totalPoints, updateGame } from '../game/game'
import type { Song } from '../game/song'
import { makeSearchable } from '../songs/search'
import { createTestSong } from '../testSong'
import { RoundPanel } from './RoundPanel'

const answer = createTestSong({ id: 1, title: 'Laužo šviesa' })
const sameArtist = createTestSong({ id: 2, title: 'Meilės laivas' })
const featuringArtist = createTestSong({
  id: 3,
  title: 'Duetas (feat. Foje)',
  artist: 'Antis',
  performers: ['Antis', 'FOJE'],
})
const others = [4, 5, 6, 7, 8].map((id) =>
  createTestSong({ id, title: `Kita ${id}`, artist: 'Antis', performers: ['Antis'] }),
)
const songs = [answer, sameArtist, featuringArtist, ...others]
const audio = { duration: 27, sampleRate: 100, getChannelData: () => new Float32Array(3_000) }
const readyAudio = () => Promise.resolve(audio as unknown as AudioBuffer)
const player: Player = {
  wake: vi.fn(),
  load: vi.fn(),
  play: vi.fn(),
  stop: vi.fn(),
  position: () => null,
  setVolume: vi.fn(),
  readSpectrum: () => new Uint8Array(512),
}

type GamePanelProps = Partial<ComponentProps<typeof RoundPanel>> & {
  rules?: { suddenDeath: boolean; isEndless: boolean }
}

function GamePanel({
  rules = { suddenDeath: false, isEndless: false },
  ...changes
}: GamePanelProps) {
  const [game, onAction] = useReducer(updateGame, startGame([answer], rules))

  return (
    <RoundPanel
      round={currentRound(game)}
      preview={{ audioUrl: 'song.m4a', storeUrl: 'https://music.test' }}
      status={game.status}
      total={totalPoints(game)}
      isLastRound
      isEndless={game.isEndless}
      isSuddenDeath={game.suddenDeath}
      isLoading={false}
      isLoadingMore={false}
      increment={5}
      player={player}
      loadAudio={readyAudio}
      songs={makeSearchable(songs)}
      onAction={onAction}
      onNewGame={vi.fn()}
      onQuit={vi.fn()}
      {...changes}
    />
  )
}

async function renderRound(changes: GamePanelProps = {}) {
  const view = render(<GamePanel {...changes} />)
  await act(() => Promise.resolve())

  return view
}

async function guess({ title }: Song) {
  await userEvent.type(screen.getByRole('combobox'), `${title}{Enter}`)
}

const unlockButton = () => screen.getByRole('button', { name: /^\+/ })
const messages = () => screen.getAllByRole('status').at(-1)

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
})

afterEach(() => vi.unstubAllGlobals())

test('a wrong guess costs nothing once the song is worth its minimum', async () => {
  await renderRound()
  for (let unlock = 0; unlock < 6; unlock++) {
    await userEvent.click(unlockButton())
  }

  for (const song of others) {
    await guess(song)
    expect(messages()).toHaveTextContent('That costs 500 points.')
  }
  expect(screen.getByText('500 points if you guess now')).toBeInTheDocument()

  await guess(sameArtist)
  expect(messages()).toHaveTextContent('Right artist, wrong song. No points lost.')
})

test('says when a wrong guess has the right artist, also when featured', async () => {
  await renderRound()

  await guess(sameArtist)
  expect(messages()).toHaveTextContent('Right artist, wrong song. That costs 500 points.')
  await guess(featuringArtist)
  expect(messages()).toHaveTextContent('Right artist, wrong song. That costs 500 points.')
  await guess(featuringArtist)
  expect(messages()).toHaveTextContent('You already tried Duetas (feat. Foje). No points lost.')
})

test('does not mention the artist when that would say nothing', async () => {
  await renderRound({ canHintArtist: false })
  await guess(sameArtist)

  expect(messages()).toHaveTextContent('Not Meilės laivas. That costs 500 points.')
})

test('the unlock button shows its price until there is nothing to unlock', async () => {
  await renderRound()

  expect(unlockButton()).toHaveAccessibleName('+5s, costs 4,825 points')
  expect(unlockButton()).toHaveTextContent('+5s−4,825')

  for (let unlock = 0; unlock < 6; unlock++) {
    await userEvent.click(unlockButton())
  }
  expect(unlockButton()).toHaveAccessibleName('+5s, free')
  expect(unlockButton()).toHaveTextContent(/^\+5s$/)
  expect(unlockButton()).toBeDisabled()
})

test('a marker behind the end of a shorter song plays it from the start', async () => {
  await renderRound({ increment: 30 })
  await userEvent.click(unlockButton())
  const slider = screen.getByRole('slider', { name: 'Song position' })
  const stop = () => userEvent.click(screen.getByRole('button', { name: 'Stop' }))
  await stop()
  slider.focus()
  await userEvent.keyboard('{PageDown}')
  await userEvent.click(screen.getByRole('button', { name: 'Play from 29s' }))
  expect(player.play).toHaveBeenLastCalledWith(audio, 0, 30, expect.any(Function))
  await stop()

  slider.focus()
  await userEvent.keyboard('{PageDown}{PageDown}{PageDown}{PageDown}')
  await userEvent.click(screen.getByRole('button', { name: /^Play from 26/ }))
  expect(player.play).toHaveBeenLastCalledWith(audio, 26, 30, expect.any(Function))
})

test('the first round explains one step at a time until the first guess', async () => {
  const onHintsSeen = vi.fn()
  const { rerender } = await renderRound({ showHints: true, onHintsSeen })

  expect(messages()).toHaveTextContent('Press Play to hear the first 0.1s.')
  await userEvent.click(screen.getByRole('button', { name: 'Play' }))
  expect(messages()).toHaveTextContent(/^Know it\?/)
  expect(onHintsSeen).not.toHaveBeenCalled()

  await guess(others[0] as Song)
  expect(messages()).toHaveTextContent('Not Kita 4. That costs 500 points.')
  expect(messages()).not.toHaveTextContent('Know it?')

  rerender(<GamePanel showHints={false} onHintsSeen={onHintsSeen} />)
  await guess(others[1] as Song)
  expect(onHintsSeen).toHaveBeenCalledOnce()
})

test('skipping ends the hints and loading hides them', async () => {
  const onHintsSeen = vi.fn()
  await renderRound({ showHints: true, onHintsSeen, loadAudio: () => new Promise(() => undefined) })

  expect(messages()).toHaveTextContent(/^Loading the song…$/)
  await userEvent.click(screen.getByRole('button', { name: 'Skip song' }))
  expect(onHintsSeen).toHaveBeenCalledOnce()
})

test('there are no hints after the first round', async () => {
  await renderRound()

  expect(messages()).toBeEmptyDOMElement()
})

test('a failed song keeps its own message and the focus while it loads again', async () => {
  const loadAudio = vi.fn(readyAudio).mockRejectedValueOnce(new Error('Offline'))
  await renderRound({ loadAudio })
  await guess(others[0] as Song)

  expect(screen.getByText('Not Kita 4. That costs 500 points.')).toBeVisible()
  expect(screen.getByText(/^This song could not be loaded\.$/)).toBeVisible()

  loadAudio.mockReturnValueOnce(new Promise(() => undefined))
  screen.getByRole('button', { name: 'Try again' }).focus()
  await userEvent.keyboard('{Enter}')
  expect(screen.getByText('Loading the song…')).toBeVisible()
  expect(messages()).toHaveFocus()
})

test('the answer card describes the result and how it was reached', async () => {
  await renderRound()
  await guess(others[0] as Song)
  await userEvent.click(unlockButton())
  await guess(answer)
  const card = screen.getByRole('dialog', { name: answer.title })

  expect(card).toHaveAccessibleDescription(/Foje.*4,675 points.*Heard 5\.10s, 1 wrong guess/)
  expect(screen.getByRole('button', { name: 'See your score' })).toHaveFocus()
  expect(screen.getByRole('button', { name: 'See your score' })).not.toHaveAttribute(
    'aria-disabled',
    'true',
  )
})

test('the answer card does not pretend to play a song that failed to load', async () => {
  await renderRound({ loadAudio: () => Promise.reject(new Error('Offline')) })
  await guess(answer)

  expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument()
  expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Play' })).toBeDisabled()
})

test('the answer card waits for a press when the browser still blocks sound', async () => {
  vi.stubGlobal('navigator', { userActivation: { hasBeenActive: false } })
  const round = { song: answer, unlockedSeconds: 5, wrongGuessIds: [4], points: 4_699 }
  await renderRound({ round: { ...round, outcome: 'guessed' }, status: 'reviewing' })
  const card = within(screen.getByRole('dialog'))
  expect(player.play).not.toHaveBeenCalled()

  await userEvent.click(card.getByRole('button', { name: 'Play' }))
  expect(player.play).toHaveBeenCalledWith(audio, 0, 30, expect.any(Function))
  expect(card.getByRole('button', { name: 'Stop' })).toBeVisible()
})

test('the answer card explains a problem and keeps the focus while trying again', async () => {
  const endless = { suddenDeath: false, isEndless: true }
  const notice = 'More songs could not be loaded.'
  const { rerender } = await renderRound({ rules: endless, notice })
  await userEvent.click(screen.getByRole('button', { name: 'Skip song' }))

  expect(screen.getByRole('alert')).toHaveTextContent(notice)
  expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus()

  rerender(<GamePanel rules={endless} isLoadingMore />)
  expect(screen.getByRole('button', { name: 'Finding songs…' })).toHaveFocus()
  expect(screen.getByRole('button', { name: 'Finding songs…' })).toHaveAttribute(
    'aria-disabled',
    'true',
  )
})

test('a lost game can be restarted while more songs are still loading', async () => {
  const onNewGame = vi.fn()
  await renderRound({
    rules: { suddenDeath: true, isEndless: true },
    isLoadingMore: true,
    onNewGame,
  })
  await userEvent.click(screen.getByRole('button', { name: 'Give up' }))
  await userEvent.click(screen.getAllByRole('button', { name: 'Give up' }).at(-1) as Element)

  await waitFor(async () => {
    await userEvent.click(screen.getByRole('button', { name: 'New game' }))
    expect(onNewGame).toHaveBeenCalled()
  })
})
