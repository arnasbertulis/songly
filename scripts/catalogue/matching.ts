import { normalise } from '../../src/songs/normalise.ts'

export type ChartSong = {
  artist: string
  title: string
}

export type AppleSong = {
  trackId: number
  trackName: string
  artistId: number
  artistName: string
  previewUrl?: string
  artworkUrl100?: string
}

const ALTERNATE_VERSION =
  /\b(remix|mix|mixed|live|karaoke|instrumental|acoustic|sped up|slowed|nightcore|cover|tribute|demo|a cappella|acapella|(?<!radio )edit|reprise|commentary|workout|lullaby|8d|re-?recorded|orchestral|piano version)\b/gi
const FEATURED_ARTISTS = /[([](w\/|with |feat\.?|ft\.?|from |[^)\]]* vs\.? )[^)\]]*[)\]]/gi
const CREDIT_WORDS = ['and', 'featuring', 'feat', 'ft', 'from', 'vs', 'with', 'w', 'x']
const SAME_RECORDING_LABEL = /\b(original|radio edit|edit)\b/g
const SUBTITLE = /\s*([([][^)\]]*[)\]]| - .*$)/g
const REMASTER = /\s*([([][^)\]]*remaster[^)\]]*[)\]]|- [^-]*remaster.*$)/gi

export function removeRemasterLabel(title: string): string {
  return title.replace(REMASTER, '').trim()
}

export function songKey({ artist, title }: ChartSong): string {
  return `${normalise(artist)}|${coreTitle(title)}`
}

export function recordingKey({ artistName, trackName }: AppleSong): string {
  const credits = [artistName, ...(trackName.match(FEATURED_ARTISTS) ?? [])].join(' ')
  const names = normalise(credits)
    .split(' ')
    .filter((word) => !CREDIT_WORDS.includes(word))
  const title = normalise(coreTitle(trackName).replace(SAME_RECORDING_LABEL, ''))

  return `${[...new Set(names)].sort().join(' ')}|${title}`
}

export function removeDuplicates<T extends ChartSong>(songs: T[]): T[] {
  const seen = new Set<string>()

  return songs.filter((song) => {
    const key = songKey(song)
    const isNew = !seen.has(key)
    seen.add(key)
    return isNew
  })
}

export function findMatch(song: ChartSong, candidates: AppleSong[]): AppleSong | undefined {
  const suitable = candidates.filter(
    (candidate) =>
      candidate.previewUrl !== undefined &&
      isSameArtist(song.artist, candidate.artistName) &&
      versionOf(candidate.trackName) === versionOf(song.title),
  )

  return (
    preferSoloArtist(song, suitable, coreTitle) ??
    preferSoloArtist(song, suitable, titleWithoutSubtitle)
  )
}

function preferSoloArtist(
  song: ChartSong,
  candidates: AppleSong[],
  simplify: (title: string) => string,
): AppleSong | undefined {
  const title = simplify(song.title)
  const matches = candidates.filter((candidate) => simplify(candidate.trackName) === title)

  return (
    matches.find((match) => normalise(match.artistName) === normalise(song.artist)) ?? matches[0]
  )
}

function titleWithoutSubtitle(title: string): string {
  const mainTitle = title.replace(SUBTITLE, '')

  return coreTitle(normalise(mainTitle) ? mainTitle : title)
}

function coreTitle(title: string): string {
  return normalise(removeRemasterLabel(title.replace(FEATURED_ARTISTS, '')))
}

function versionOf(title: string): string {
  const words = title.toLowerCase().match(ALTERNATE_VERSION) ?? []

  return [...new Set(words)].sort().join()
}

function isSameArtist(expected: string, actual: string): boolean {
  return ` ${normalise(actual)} `.includes(` ${normalise(expected)} `)
}
