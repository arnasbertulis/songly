import { loop, type Moment } from './animation.ts'
import { bar, COLORS, picture, text, type Motion } from './drawing.ts'

const DURATION = 2.4
const BARS = [
  { height: 18, delay: 0 },
  { height: 34, delay: 0.15 },
  { height: 24, delay: 0.3 },
]

export function drawPlayButton(motion: Motion): string {
  const bounce = (delay: number): Moment[] => [
    [0, 'transform:none'],
    [delay, 'transform:none'],
    [delay + 0.2, 'transform:scaleY(0.5)'],
    [delay + 0.45, 'transform:scaleY(1.25)'],
    [delay + 0.7, 'transform:scaleY(0.8)'],
    [delay + 0.95, 'transform:none'],
  ]

  return picture({
    width: 300,
    height: 80,
    title: 'Play Songly',
    motion,
    animations: BARS.map(({ delay }, index) =>
      loop(`beat${index}`, DURATION, bounce(delay), 'ease-in-out'),
    ),
    body: `<rect width="300" height="80" rx="40" fill="${COLORS.yellow}"/>
${BARS.map(({ height }, index) => bar(44 + index * 13, 40, 7, height, `id="beat${index}" class="centred" fill="${COLORS.onYellow}"`)).join('')}
${text('Play Songly', 98, 51, { size: 32, color: COLORS.onYellow })}`,
  })
}
