import type { ChartSong } from './matching.ts'

const CHARTS_URL = 'https://kworb.net/spotify'

export async function fetchChart(path: string): Promise<ChartSong[]> {
  const response = await fetch(`${CHARTS_URL}/${path}`)

  if (!response.ok) {
    throw new Error(`Chart ${path} responded with ${response.status}`)
  }

  return parseChart(await response.text())
}

export function parseChart(html: string): ChartSong[] {
  return [...html.matchAll(/<td class="text[^"]*"><div>(.*?)<\/div>/gs)].flatMap(
    ([, cell = '']) => {
      const [artist, ...title] = decodeHtml(cell.replace(/<[^>]+>/g, '')).split(' - ')

      return artist && title.length > 0
        ? [{ artist: artist.trim(), title: title.join(' - ').trim() }]
        : []
    },
  )
}

function decodeHtml(text: string): string {
  return text
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}
