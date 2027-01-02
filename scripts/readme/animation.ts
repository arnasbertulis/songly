export type Moment = [second: number, style: string]

type Visit = { from: number; until: number }

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** Repeats the moments forever. The last one holds until the loop starts again. */
export function loop(id: string, duration: number, moments: Moment[], easing = EASE_OUT): string {
  const [, lastStyle] = moments.at(-1) ?? [0, '']
  const steps = [...moments, [duration, lastStyle] as const].map(
    ([second, style]) => `${percent(second / duration)}{${style}}`,
  )

  return `#${id}{animation:${id} ${duration}s ${easing} infinite both}@keyframes ${id}{${steps.join('')}}`
}

/** Slides in from below, stays, and leaves upwards. */
export function visit({ from, until }: Visit): Moment[] {
  return [
    [0, 'opacity:0;transform:translateY(28px)'],
    [from, 'opacity:0;transform:translateY(28px)'],
    [from + 0.45, 'opacity:1;transform:none'],
    [until, 'opacity:1;transform:none'],
    [until + 0.2, 'opacity:0;transform:translateY(-18px)'],
  ]
}

/** Starts in view, leaves, and comes back before the loop starts again. */
export function awayBetween({ from, until }: Visit): Moment[] {
  return [
    [0, 'opacity:1;transform:none'],
    [from, 'opacity:1;transform:none'],
    [from + 0.2, 'opacity:0;transform:translateY(-18px)'],
    [until - 0.01, 'opacity:0;transform:translateY(-18px)'],
    [until, 'opacity:0;transform:translateY(28px)'],
    [until + 0.45, 'opacity:1;transform:none'],
  ]
}

/** Shows something at once and hides it at once. */
export function flash({ from, until }: Visit): Moment[] {
  return [
    [0, 'opacity:0'],
    [from - 0.01, 'opacity:0'],
    [from, 'opacity:1'],
    [until - 0.01, 'opacity:1'],
    [until, 'opacity:0'],
  ]
}

function percent(share: number): string {
  return `${Number((share * 100).toFixed(2))}%`
}
