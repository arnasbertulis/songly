import type { ChartSong } from './matching.ts'

const CHARTS_URL = 'https://kworb.net/spotify'
const SLEEP_NOISE = /white noise.*(loopable|\d hz)/i

export type RankedSong = ChartSong & {
  streams?: number
  chartStreams?: number
  artistPageId?: string
}

export type StreamedTitle = {
  title: string
  streams: number
}

type ChartRow = {
  name: string
  numbers: number[]
  artistPageId?: string
}

export async function fetchAllTimeChart(): Promise<RankedSong[]> {
  return parseAllTimeChart(await readPage(await requestPage('songs.html')))
}

export async function fetchWeeklyChart(): Promise<RankedSong[]> {
  return parseWeeklyChart(await readPage(await requestPage('country/global_weekly_totals.html')))
}

export async function fetchArtistPage(artistPageId: string): Promise<StreamedTitle[]> {
  const response = await requestPage(`artist/${artistPageId}_songs.html`)

  return response.status === 404 ? [] : parseArtistPage(await readPage(response))
}

export function isMusic({ title }: ChartSong): boolean {
  return !SLEEP_NOISE.test(title)
}

export function parseAllTimeChart(html: string): RankedSong[] {
  return parseRows(html).flatMap(({ name, numbers }) =>
    splitName(name).map((song) => ({ ...song, streams: numbers[0] })),
  )
}

export function parseWeeklyChart(html: string): RankedSong[] {
  return parseRows(html).flatMap(({ name, numbers, artistPageId }) =>
    splitName(name).map((song) => ({ ...song, chartStreams: numbers.at(-1), artistPageId })),
  )
}

export function parseArtistPage(html: string): StreamedTitle[] {
  return parseRows(html).map(({ name, numbers: [streams = 0] }) => ({ title: name, streams }))
}

function requestPage(path: string): Promise<Response> {
  return fetch(`${CHARTS_URL}/${path}`, { signal: AbortSignal.timeout(60_000) })
}

async function readPage(response: Response): Promise<string> {
  if (!response.ok) {
    throw new Error(`Chart ${response.url} responded with ${response.status}`)
  }

  return response.text()
}

function parseRows(html: string): ChartRow[] {
  return html.split('<tr').flatMap((row) => {
    const [, cell] = /<td class="text[^"]*"><div>(.*?)<\/div>/s.exec(row) ?? []

    return cell === undefined
      ? []
      : [
          {
            name: decodeHtml(cell.replace(/<[^>]+>/g, '')).trim(),
            numbers: [...row.matchAll(/<td[^>]*>([\d,]+)<\/td>/g)].map(([, number = '']) =>
              Number(number.replaceAll(',', '')),
            ),
            artistPageId: /\/artist\/(\w+)\.html/.exec(cell)?.[1],
          },
        ]
  })
}

function splitName(name: string): ChartSong[] {
  const [artist, ...title] = name.split(' - ')

  return artist && title.length > 0
    ? [{ artist: artist.trim(), title: title.join(' - ').trim() }]
    : []
}

function decodeHtml(text: string): string {
  return text
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}
