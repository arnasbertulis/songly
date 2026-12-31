import type { Song } from '../game/song'

export const COVER_SERVERS = ['is1-ssl', 'is2-ssl', 'is3-ssl'] as const

export type CoverServer = (typeof COVER_SERVERS)[number]

export function coverUrl({ cover }: Song, size: number, server: CoverServer): string {
  return `https://${server}.mzstatic.com/image/thumb/${cover}/${size}x${size}bb.jpg`
}

export function coverPath(artworkUrl: string): string {
  return new URL(artworkUrl).pathname.split('/').slice(3, -1).join('/')
}
