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
}

const ALTERNATE_VERSION =
  /\b(remix|mix|live|karaoke|instrumental|acoustic|sped up|slowed|nightcore|cover|tribute|demo|a cappella|acapella|(?<!radio )edit|reprise|commentary|workout|lullaby|8d|re-?recorded|orchestral|piano version)\b/i
const FEATURED_ARTISTS = /[([](w\/|with |feat\.?|ft\.?|from )[^)\]]*[)\]]/gi
const SUBTITLE = /\s*([([][^)\]]*[)\]]| - .*$)/g
const REMASTER = /\s*([([][^)\]]*remaster[^)\]]*[)\]]|- [^-]*remaster.*$)/gi

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’‘`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export function removeRemasterLabel(title: string): string {
  return title.replace(REMASTER, '').trim()
}

export function songKey({ artist, title }: ChartSong): string {
  return `${normalise(artist)}|${coreTitle(title)}`
}

export function removeDuplicates(songs: ChartSong[]): ChartSong[] {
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
      isAlternateVersion(candidate.trackName) === isAlternateVersion(song.title),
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

function isAlternateVersion(title: string): boolean {
  return ALTERNATE_VERSION.test(title)
}

function isSameArtist(expected: string, actual: string): boolean {
  return ` ${normalise(actual)} `.includes(` ${normalise(expected)} `)
}
