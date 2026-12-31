import type { ReactNode } from 'react'

function Icon({ children, className = 'size-6' }: { children: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  )
}

export function PlayIcon() {
  return (
    <Icon>
      <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
    </Icon>
  )
}

export function StopIcon() {
  return (
    <Icon>
      <rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" />
    </Icon>
  )
}

export function CheckIcon() {
  return (
    <Icon className="size-4">
      <path d="m5 12.5 4.5 4.5L19 7.5" strokeWidth="3.5" />
    </Icon>
  )
}

export function CrossIcon() {
  return (
    <Icon className="size-4 shrink-0">
      <path d="m7 7 10 10m0-10L7 17" strokeWidth="2.5" />
    </Icon>
  )
}

export function ChevronIcon() {
  return (
    <Icon className="size-5 shrink-0">
      <path d="m9 6 6 6-6 6" />
    </Icon>
  )
}

export function SettingsIcon() {
  return (
    <Icon>
      <path d="M4 8h7m6 0h3M4 16h3m6 0h7" />
      <circle cx="14" cy="8" r="2.5" />
      <circle cx="10" cy="16" r="2.5" />
    </Icon>
  )
}

export function VolumeIcon({ volume }: { volume: number }) {
  return (
    <Icon>
      <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z" fill="currentColor" />
      {volume === 0 && <path d="m16 9.5 5 5m0-5-5 5" />}
      {volume > 0 && <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5" />}
      {volume > 0.5 && <path d="M18 7a7 7 0 0 1 0 10" />}
    </Icon>
  )
}
