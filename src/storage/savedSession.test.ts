import { beforeEach, expect, test } from 'vitest'
import { startGame, updateGame, type Game } from '../game/game'
import { loadCatalogue } from '../songs/catalogues'
import { ALL_ARTISTS } from '../songs/artistFilter'
import { createTestSong } from '../testSong'
import { restoreSession, saveSession, type Session } from './savedSession'

const KEY = 'songly.session'
const preview = { audioUrl: 'https://preview.test/song.wav', storeUrl: 'https://music.test/song' }

beforeEach(() => sessionStorage.clear())

async function createSession(change: (game: Game) => Game = (game) => game): Promise<Session> {
  const catalogue = await loadCatalogue('lithuanian')
  const songs = catalogue.slice(0, 2)

  return {
    id: 1,
    game: change(startGame(songs, { suddenDeath: false, isEndless: true })),
    request: {
      mode: 'lithuanian',
      isEndless: true,
      endlessDifficulties: ['easy'],
      artists: ALL_ARTISTS,
      uniqueArtists: true,
      heardIds: [],
    },
    catalogue,
    previews: new Map(songs.map(({ id }) => [id, preview])),
    previousHighScore: 0,
  }
}

test('brings back the saved game', async () => {
  const session = await createSession((game) => updateGame(game, { type: 'unlock', seconds: 2 }))
  saveSession(session)

  expect(await restoreSession()).toEqual(session)
})

test('brings back an open answer card', async () => {
  const session = await createSession((game) => updateGame(game, { type: 'skip' }))
  saveSession(session)

  expect(await restoreSession()).toEqual(session)
})

test('brings back an endless game that repeats a song', async () => {
  const session = await createSession((game) =>
    updateGame(game, { type: 'extend', songs: game.rounds.map(({ song }) => song) }),
  )
  saveSession(session)

  expect(await restoreSession()).toEqual(session)
})

test('forgets a request that the reload has stopped', async () => {
  const session = await createSession()
  saveSession({ ...session, moreSongs: 'loading' })

  expect(await restoreSession()).toEqual(session)
})

test('forgets the game when it is over', async () => {
  saveSession(await createSession())
  saveSession(undefined)

  expect(await restoreSession()).toBeUndefined()
})

test.each(['not json', 'null', '{}', '[]', '5'])('ignores the broken value %s', async (saved) => {
  sessionStorage.setItem(KEY, saved)

  expect(await restoreSession()).toBeUndefined()
})

test.each([
  ['an unknown mode', { request: { mode: 'polish' } }],
  ['a missing artist filter', { request: { mode: 'lithuanian' } }],
  ['a missing preview', { previews: [] }],
  ['a broken preview', { previews: [[1300398902, { audioUrl: 5 }]] }],
  ['a round that does not exist', { game: { roundIndex: 7 } }],
  ['no rounds', { game: { rounds: [] } }],
  ['an unknown status', { game: { status: 'paused' } }],
  ['a status that does not fit the round', { game: { status: 'reviewing' } }],
])('ignores a saved game with %s', async (_, changes: Record<string, object>) => {
  saveSession(await createSession())
  const saved = JSON.parse(sessionStorage.getItem(KEY) ?? '') as Record<string, object>
  const { game = {}, ...others } = changes
  sessionStorage.setItem(
    KEY,
    JSON.stringify({ ...saved, ...others, game: { ...saved.game, ...game } }),
  )

  expect(await restoreSession()).toBeUndefined()
})

test('ignores a game with a song that is no longer in the list', async () => {
  const session = await createSession()
  const song = createTestSong({ id: 1 })
  const game = startGame([song], { suddenDeath: false, isEndless: false })
  saveSession({ ...session, game, previews: new Map([[1, preview]]) })

  expect(await restoreSession()).toBeUndefined()
})
