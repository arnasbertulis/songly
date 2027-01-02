import { readFileSync } from 'node:fs'

const FONT_FILE =
  'node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2'

export const COLORS = {
  canvas: '#0b0c11',
  field: '#1d202b',
  unlit: '#2b2f3f',
  ink: '#eceef5',
  soft: '#a3a8bb',
  dim: '#777b91',
  yellow: '#f8e287',
  onYellow: '#2a2d3e',
}

export type Motion = 'moving' | 'still'

type Picture = {
  width: number
  height: number
  title: string
  animations: string[]
  motion: Motion
  body: string
}

/** GitHub shows images without access to other files, so the font is part of the picture. */
export function picture({ width, height, title, animations, motion, body }: Picture): string {
  const font = readFileSync(FONT_FILE).toString('base64')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">
<title>${title}</title>
<style>
@font-face{font-family:Gabarito;font-weight:400 900;src:url(data:font/woff2;base64,${font})}
text{font-family:Gabarito,ui-rounded,system-ui,sans-serif;font-weight:600}
.later{opacity:0}
.centred{transform-box:fill-box;transform-origin:center}
${motion === 'moving' ? animations.join('\n') : ''}
</style>
${body}
</svg>
`
}

type TextOptions = { size: number; color?: string; anchor?: 'start' | 'middle' | 'end' }

export function text(
  content: string,
  x: number,
  y: number,
  { size, color = COLORS.ink, anchor = 'start' }: TextOptions,
): string {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${content}</text>`
}

export function bar(x: number, middle: number, width: number, height: number, attributes: string) {
  return `<rect x="${x}" y="${middle - height / 2}" width="${width}" height="${height}" rx="${width / 2}" ${attributes}/>`
}
