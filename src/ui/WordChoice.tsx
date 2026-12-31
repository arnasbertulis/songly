import type { ReactNode } from 'react'

type WordChoiceProps = {
  type: 'radio' | 'checkbox' | 'switch'
  name?: string
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
  children: ReactNode
}

export function WordChoice({
  type,
  name,
  checked,
  onChange,
  className = 'has-checked:text-ink',
  children,
}: WordChoiceProps) {
  return (
    <label
      className={`cursor-pointer rounded-lg font-medium tracking-tight whitespace-nowrap text-dim transition-colors select-none not-has-checked:hover:text-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink ${className}`}
    >
      <input
        type={type === 'radio' ? 'radio' : 'checkbox'}
        role={type}
        name={name}
        className="sr-only"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {children}
    </label>
  )
}
