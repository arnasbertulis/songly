import type { Song } from '../game/song'

export type Preview = {
  audioUrl: string
  storeUrl: string
}

type AppleSong = {
  trackId: number
  previewUrl?: string
  trackViewUrl: string
}

export async function fetchPreviews(songs: Song[]): Promise<Map<number, Preview>> {
  const countries = [...new Set(songs.map(({ country }) => country))]
  const responses = await Promise.all(
    countries.map((country) =>
      lookUp(
        songs.filter((song) => song.country === country).map(({ id }) => id),
        country,
      ),
    ),
  )

  return new Map(
    responses
      .flat()
      .flatMap(({ trackId, previewUrl, trackViewUrl }) =>
        previewUrl ? [[trackId, { audioUrl: previewUrl, storeUrl: trackViewUrl }] as const] : [],
      ),
  )
}

async function lookUp(ids: number[], country: string): Promise<AppleSong[]> {
  const response = await fetch(
    `https://itunes.apple.com/lookup?id=${ids.join(',')}&country=${country}`,
  )

  if (!response.ok) {
    throw new Error(`Apple answered with status ${response.status}`)
  }

  const { results } = (await response.json()) as { results: AppleSong[] }
  return results
}
