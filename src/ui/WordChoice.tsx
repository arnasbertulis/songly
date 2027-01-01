import type { ReactNode } from 'react'

type WordChoiceProps = {
  type: 'radio' | 'checkbox' | 'switch'
  name?: string
  describedBy?: string
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
  children: ReactNode
}

export function WordChoice({
  type,
  name,
  describedBy,
  checked,
  onChange,
  className = 'has-checked:text-ink',
  children,
}: WordChoiceProps) {
  return (
    <label
      className={`relative block cursor-pointer rounded-xl px-2 py-2 font-medium tracking-tight whitespace-nowrap text-dim decoration-2 underline-offset-[0.3em] transition-colors select-none not-has-checked:hover:text-soft has-checked:underline has-focus-visible:outline-3 has-focus-visible:-outline-offset-1 has-focus-visible:outline-ink ${className}`}
    >
      <input
        type={type === 'radio' ? 'radio' : 'checkbox'}
        role={type}
        name={name}
        aria-describedby={describedBy}
        className="sr-only"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {children}
    </label>
  )
}
