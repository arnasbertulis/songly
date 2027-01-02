import type { Game, Round } from '../game/game'
import { FIRST_UNLOCK_SECONDS, PREVIEW_SECONDS } from '../game/scoring'
import type { Song } from '../game/song'
import { loadCatalogue, MODES } from '../songs/catalogues'
import type { GameRequest } from '../songs/prepareGame'
import type { Preview } from '../songs/previews'
import { isArtistFilter, isDifficulties } from './gameOptions'

const KEY = 'songly.session'
const STATUSES = ['playing', 'reviewing', 'finished', 'lost']
const OUTCOMES = ['playing', 'guessed', 'skipped']

export type Session = {
  id: number
  game: Game
  request: GameRequest
  catalogue: Song[]
  previews: Map<number, Preview>
  previousHighScore: number
  moreSongs?: 'loading' | 'failed'
}

type SavedRound = Omit<Round, 'song'> & { songId: number }

type SavedSession = Pick<Session, 'id' | 'request' | 'previousHighScore'> & {
  game: Omit<Game, 'rounds'> & { rounds: SavedRound[] }
  previews: [number, Preview][]
}

export function saveSession(session: Session | undefined) {
  try {
    if (session) {
      sessionStorage.setItem(KEY, JSON.stringify(toSaved(session)))
    } else {
      sessionStorage.removeItem(KEY)
    }
  } catch {
    console.warn('Could not save the game in this browser')
  }
}

export async function restoreSession(): Promise<Session | undefined> {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null')

    return isSavedSession(saved)
      ? fromSaved(saved, await loadCatalogue(saved.request.mode))
      : undefined
  } catch {
    return undefined
  }
}

function toSaved({ id, game, request, previews, previousHighScore }: Session): SavedSession {
  const rounds = game.rounds.map(({ song, ...round }) => ({ ...round, songId: song.id }))

  return { id, game: { ...game, rounds }, request, previews: [...previews], previousHighScore }
}

function fromSaved({ game, previews, ...rest }: SavedSession, catalogue: Song[]): Session {
  const songs = new Map(catalogue.map((song) => [song.id, song]))
  const rounds = game.rounds.map(({ songId, ...round }) => {
    const song = songs.get(songId)

    if (!song) {
      throw new Error(`Song ${songId} is no longer in the list`)
    }

    return { ...round, song }
  })

  return { ...rest, game: { ...game, rounds }, catalogue, previews: new Map(previews) }
}

function isSavedSession(value: unknown): value is SavedSession {
  const { id, game, request, previews, previousHighScore } = value as SavedSession
  const previewIds = new Set(previews.filter(isPreviewEntry).map(([songId]) => songId))

  return (
    Number.isFinite(id) &&
    Number.isFinite(previousHighScore) &&
    isRequest(request) &&
    isGame(game) &&
    game.rounds.every(({ songId }) => previewIds.has(songId))
  )
}

function isRequest(request: GameRequest): boolean {
  return (
    MODES.includes(request.mode) &&
    typeof request.isEndless === 'boolean' &&
    typeof request.uniqueArtists === 'boolean' &&
    isDifficulties(request.endlessDifficulties) &&
    isArtistFilter(request.artists) &&
    isNumbers(request.heardIds)
  )
}

function isGame({ status, rounds, roundIndex, suddenDeath, isEndless }: SavedSession['game']) {
  const isPlaying = rounds[roundIndex]?.outcome === 'playing'

  return (
    STATUSES.includes(status) &&
    typeof suddenDeath === 'boolean' &&
    typeof isEndless === 'boolean' &&
    rounds.every(isRound) &&
    rounds[roundIndex] !== undefined &&
    isPlaying === (status === 'playing')
  )
}

function isRound({ unlockedSeconds, wrongGuessIds, outcome, points }: SavedRound): boolean {
  return (
    unlockedSeconds >= FIRST_UNLOCK_SECONDS &&
    unlockedSeconds <= PREVIEW_SECONDS &&
    isNumbers(wrongGuessIds) &&
    OUTCOMES.includes(outcome) &&
    Number.isFinite(points)
  )
}

function isPreviewEntry([songId, preview]: [number, Preview]): boolean {
  return (
    Number.isFinite(songId) &&
    typeof preview.audioUrl === 'string' &&
    typeof preview.storeUrl === 'string'
  )
}

function isNumbers(value: unknown): boolean {
  return Array.isArray(value) && value.every(Number.isFinite)
}
