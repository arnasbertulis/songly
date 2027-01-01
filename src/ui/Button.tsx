import type { ComponentProps } from 'react'

const LOOKS = {
  main: 'font-medium turning-accent text-on-accent hover:brightness-105',
  plain: 'bg-raised text-ink ring-2 ring-line ring-inset hover:ring-soft',
  quiet: 'text-soft hover:text-ink',
  word: 'text-ink hover:text-accent-deep',
}

type ButtonProps = ComponentProps<'button'> & { look?: keyof typeof LOOKS }

export function Button({ look = 'plain', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`rounded-full px-5 py-3 transition select-none active:scale-97 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 ${LOOKS[look]} ${className}`}
      {...props}
    />
  )
}
