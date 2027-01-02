import { pointsForCorrectGuess } from '../../src/game/scoring.ts'
import { awayBetween, flash, loop, visit, type Moment } from './animation.ts'
import { bar, COLORS, picture, text, type Motion } from './drawing.ts'

const WIDTH = 1280
const HEIGHT = 640
const DURATION = 14

const LEFT = 76
const RIGHT = 1204
const BASELINE = 560
const MIDDLE = 240

const BAR_WIDTH = 36
const BAR_GAP = (RIGHT - LEFT - BAR_WIDTH) / 16
const BAR_HEIGHTS = [
  266, 148, 316, 360, 188, 226, 108, 284, 338, 162, 256, 86, 208, 350, 298, 130, 176,
]
const TALLEST_BOUNCING_BAR = 370
const TALLEST_DANCING_BAR = 400
const RAINBOW = ['#f8e287', '#fcc391', '#f59a9d', '#f8b4d6', '#c4adff', '#8edcf2', '#a9e2bb']

const UNLOCKED_SECONDS = [0.1, 0.6, 1.1, 1.6, 2.1]
const UNLOCK_TIMES = [3.5, 3.9, 4.3, 4.7]

const FIRST_SOUND = 0.6
const PRICE = 2.5
const SEARCH = 5.7
const TYPING = 6.4
const SUGGESTION = 7.5
const GUESS = 8.3
const SONG_ENDS = 11.6
const YOUR_TURN = 11.75
const START_AGAIN = 13.45

const SONG = { title: 'Paper Moons', artist: 'The Night Buses', typed: 'paper mo' }
const KEY_SECONDS = 0.12
const BEAT_SECONDS = 0.22
const LINE_HEIGHT = 120

const points = UNLOCKED_SECONDS.map((seconds) =>
  pointsForCorrectGuess(seconds, 0).toLocaleString('en'),
)
const finalPoints = points.at(-1) ?? ''

export function drawTrailer(motion: Motion): string {
  const scenes = [waveform(), firstWords(), price(), search(), answer(), lastWords()]

  return picture({
    width: WIDTH,
    height: HEIGHT,
    title:
      'Songly. You get this bit: the first bar of a song. More costs points. Guess the song to hear the rest.',
    animations: scenes.flatMap(({ styles }) => styles),
    motion,
    body: `<clipPath id="card"><rect width="${WIDTH}" height="${HEIGHT}" rx="28"/></clipPath>
<g clip-path="url(#card)">
<rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.canvas}"/>
${scenes.map(({ body }) => body).join('\n')}
</g>`,
  })
}

type Scene = { styles: string[]; body: string }

function waveform(): Scene {
  const bars = BAR_HEIGHTS.map(drawBar)
  const marker = drawMarker()
  const camera: Moment[] = [
    [0, 'transform:none'],
    [PRICE, 'transform:none'],
    [PRICE + 0.9, 'transform:scale(1.12)'],
    [SEARCH - 0.2, 'transform:scale(1.12)'],
    [SEARCH + 0.6, 'transform:none'],
  ]

  return {
    styles: [
      `#camera{transform-origin:${LEFT}px ${MIDDLE}px}`,
      loop('camera', DURATION, camera, 'cubic-bezier(0.77, 0, 0.175, 1)'),
      ...bars.flatMap(({ styles }) => styles),
      ...marker.styles,
    ],
    body: `<g id="camera">\n${bars.map(({ body }) => body).join('\n')}\n${marker.body}\n</g>`,
  }
}

function drawBar(height: number, index: number): Scene {
  const x = barLeft(index)
  const unlockedAt = UNLOCK_TIMES[index - 1]
  const sweep = GUESS + 0.1 + index * 0.045
  const fade = SONG_ENDS + (BAR_HEIGHTS.length - 1 - index) * 0.035
  const isFirst = index === 0
  const bounceAt = isFirst ? FIRST_SOUND : unlockedAt

  const movement: Moment[] = [
    [0, 'transform:none'],
    ...(bounceAt === undefined ? [] : bounce(bounceAt, height)),
    [sweep - 0.01, 'transform:none'],
    ...dance(height, index, sweep, fade),
    [fade + 0.4, 'transform:none'],
  ]
  const rainbow: Moment[] = [
    [0, 'opacity:0'],
    [sweep, 'opacity:0'],
    [sweep + 0.15, 'opacity:1'],
    [fade, 'opacity:1'],
    [fade + 0.3, 'opacity:0'],
  ]
  const shape = (attributes: string) => bar(x, MIDDLE, BAR_WIDTH, height, attributes)
  const styles = [loop(`bar${index}`, DURATION, movement, 'ease-in-out')]
  const layers = [shape(`fill="${isFirst ? COLORS.yellow : COLORS.unlit}"`)]

  if (unlockedAt !== undefined) {
    styles.push(loop(`lit${index}`, DURATION, flash({ from: unlockedAt, until: sweep + 0.2 })))
    layers.push(shape(`id="lit${index}" class="later" fill="${COLORS.yellow}"`))
  }

  if (!isFirst) {
    styles.push(loop(`song${index}`, DURATION, rainbow))
    layers.push(shape(`id="song${index}" class="later" fill="${rainbowColor(index)}"`))
  }

  return { styles, body: `<g id="bar${index}" class="centred">${layers.join('')}</g>` }
}

function bounce(at: number, height: number): Moment[] {
  const stretch = Math.min(1.2, TALLEST_BOUNCING_BAR / height).toFixed(2)

  return [
    [at, 'transform:none'],
    [at + 0.1, 'transform:scaleY(0.7)'],
    [at + 0.24, `transform:scaleY(${stretch})`],
    [at + 0.38, 'transform:scaleY(0.94)'],
    [at + 0.5, 'transform:none'],
  ]
}

function dance(height: number, index: number, from: number, until: number): Moment[] {
  const beats = Math.floor((until - from) / BEAT_SECONDS)

  return Array.from({ length: beats }, (_, beat) => {
    const wave =
      Math.sin(beat * 2.1 + index * 0.9) * 0.24 + Math.sin(beat * 3.7 - index * 1.7) * 0.2
    const stretch = Math.min(0.86 + wave, TALLEST_DANCING_BAR / height)

    return [from + (beat + 1) * BEAT_SECONDS, `transform:scaleY(${stretch.toFixed(2)})`]
  })
}

function drawMarker(): Scene {
  const x = barLeft(0) + (BAR_GAP + BAR_WIDTH) / 2
  const place = (step: number) => `transform:translateX(${step * BAR_GAP}px)`

  return {
    styles: [
      loop('marker', DURATION, visit({ from: PRICE + 0.3, until: GUESS })),
      loop('moves', DURATION, stepwise(place)),
      ...UNLOCKED_SECONDS.map((_, step) =>
        loop(
          `time${step}`,
          DURATION,
          flash({
            from: UNLOCK_TIMES[step - 1] ?? 0.02,
            until: UNLOCK_TIMES[step] ?? DURATION,
          }),
        ),
      ),
    ],
    body: `<g id="marker" class="later"><g id="moves">${bar(x - 3, MIDDLE, 6, 364, `fill="${COLORS.ink}"`)}${UNLOCKED_SECONDS.map(
      (seconds, step) =>
        `<g id="time${step}">${text(`${seconds}s`, x, 451, { size: 28, anchor: 'middle' })}</g>`,
    ).join('')}</g></g>`,
  }
}

function firstWords(): Scene {
  return {
    styles: [
      loop('first', DURATION, awayBetween({ from: PRICE - 0.15, until: START_AGAIN + 0.05 })),
      loop('name', DURATION, awayBetween({ from: PRICE - 0.1, until: YOUR_TURN })),
    ],
    body: `<g id="first">${text('You get this bit.', LEFT, BASELINE, { size: 92 })}</g>
<g id="name">${text('Songly', RIGHT, BASELINE, { size: 62, anchor: 'end' })}</g>`,
  }
}

function price(): Scene {
  const unit = text('points', RIGHT, BASELINE, { size: 36, color: COLORS.soft, anchor: 'end' })
  const numbers = points.map((value, step) =>
    text(value, RIGHT - 118, BASELINE + step * LINE_HEIGHT, { size: 80, anchor: 'end' }),
  )

  return {
    styles: [
      loop('costs', DURATION, visit({ from: PRICE - 0.05, until: SEARCH - 0.1 })),
      loop('points', DURATION, visit({ from: PRICE, until: GUESS })),
      loop(
        'roll',
        DURATION,
        stepwise((step) => `transform:translateY(${-step * LINE_HEIGHT}px)`),
      ),
    ],
    body: `<g id="costs" class="later">${text('More costs points.', LEFT, BASELINE, { size: 80 })}</g>
<clipPath id="window"><rect x="700" y="${BASELINE - 84}" width="${RIGHT - 700}" height="108"/></clipPath>
<g id="points" class="later">${unit}<g clip-path="url(#window)"><g id="roll">${numbers.join('')}</g></g></g>`,
  }
}

function search(): Scene {
  const typed = Array.from(SONG.typed, (_, index) => SONG.typed.slice(0, index + 1))
  const line = (content: string, color?: string) =>
    text(content, LEFT + 46, BASELINE - 13, { size: 48, color })
  const caret = `<tspan fill="${COLORS.yellow}" font-weight="400">|</tspan>`
  const typedAt = (index: number) => TYPING + index * KEY_SECONDS
  const press: Moment[] = [
    [0, 'transform:none'],
    [GUESS - 0.25, 'transform:none'],
    [GUESS - 0.12, 'transform:scale(0.96)'],
    [GUESS, 'transform:none'],
  ]

  return {
    styles: [
      loop('search', DURATION, visit({ from: SEARCH, until: GUESS })),
      loop('press', DURATION, press),
      loop('hint', DURATION, flash({ from: 0.02, until: TYPING })),
      ...typed.map((_, index) =>
        loop(
          `key${index}`,
          DURATION,
          flash({
            from: typedAt(index),
            until: index === typed.length - 1 ? SUGGESTION : typedAt(index + 1),
          }),
        ),
      ),
      loop('found', DURATION, flash({ from: SUGGESTION, until: DURATION })),
    ],
    body: `<g id="search" class="later"><g id="press" class="centred">
<rect x="${LEFT}" y="482" width="700" height="96" rx="48" fill="${COLORS.field}"/>
<g id="hint">${line('Guess by title or artist', COLORS.dim)}</g>
${typed.map((letters, index) => `<g id="key${index}">${line(letters + caret)}</g>`).join('')}
<g id="found"><rect x="${LEFT + 2}" y="484" width="696" height="92" rx="46" fill="none" stroke="${COLORS.yellow}" stroke-width="4"/>${line(`${SONG.title}<tspan dx="20" font-size="34" fill="${COLORS.soft}">${SONG.artist}</tspan>`)}</g>
</g></g>`,
  }
}

function answer(): Scene {
  const pop = (from: number): Moment[] => [
    [0, 'opacity:0;transform:scale(0.85)'],
    [from, 'opacity:0;transform:scale(0.85)'],
    [from + 0.22, 'opacity:1;transform:scale(1.06)'],
    [from + 0.45, 'opacity:1;transform:none'],
    [SONG_ENDS, 'opacity:1;transform:none'],
    [SONG_ENDS + 0.2, 'opacity:0;transform:scale(0.95)'],
  ]

  return {
    styles: [
      loop('cover', DURATION, pop(GUESS + 0.1)),
      loop('song', DURATION, visit({ from: GUESS + 0.2, until: SONG_ENDS })),
      loop('won', DURATION, pop(GUESS + 0.35)),
    ],
    body: `<clipPath id="sleeve"><rect x="${LEFT}" y="472" width="120" height="120" rx="20"/></clipPath>
<g id="cover" class="later centred"><g clip-path="url(#sleeve)">
<rect x="${LEFT}" y="472" width="120" height="120" fill="#3b3f78"/>
<path d="M76 560q30-18 60 0t60 0v32H76z" fill="#272a55"/>
<path d="M150 498a32 32 0 1 0 14 48 26 26 0 1 1-14-48z" fill="${COLORS.yellow}"/>
<circle cx="100" cy="496" r="3" fill="#fff"/><circle cx="172" cy="520" r="3" fill="#fff"/>
</g></g>
<g id="song" class="later">${text(SONG.title, 222, 530, { size: 56 })}${text(SONG.artist, 222, 578, { size: 34, color: COLORS.soft })}</g>
<g id="won" class="later centred">${text(`+${finalPoints}`, RIGHT, BASELINE, { size: 96, anchor: 'end' })}</g>`,
  }
}

function lastWords(): Scene {
  return {
    styles: [loop('turn', DURATION, visit({ from: YOUR_TURN, until: START_AGAIN }))],
    body: `<g id="turn" class="later">${text('Your turn.', LEFT, BASELINE, { size: 92 })}</g>`,
  }
}

function stepwise(style: (step: number) => string): Moment[] {
  return [
    [0, style(0)],
    ...UNLOCK_TIMES.flatMap((time, index): Moment[] => [
      [time, style(index)],
      [time + 0.28, style(index + 1)],
    ]),
    [START_AGAIN - 1, style(UNLOCK_TIMES.length)],
    [START_AGAIN, style(0)],
  ]
}

function barLeft(index: number): number {
  return LEFT + index * BAR_GAP
}

function rainbowColor(index: number): string {
  const place = Math.round((index / (BAR_HEIGHTS.length - 1)) * (RAINBOW.length - 1))

  return RAINBOW[place] ?? COLORS.yellow
}
