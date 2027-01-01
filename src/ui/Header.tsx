import type { ReactNode } from 'react'
import { useText } from '../text/text'
import { Button } from './Button'
import { SettingsIcon } from './icons'
import { VolumeControl } from './VolumeControl'

export type HeaderControls = {
  volume: number
  onChangeVolume: (volume: number) => void
  onOpenSettings: () => void
}

type HeaderProps = HeaderControls & {
  onOpenMenu?: () => void
  children?: ReactNode
}

export function Header({
  volume,
  onChangeVolume,
  onOpenSettings,
  onOpenMenu,
  children,
}: HeaderProps) {
  const text = useText()

  return (
    <header className="flex flex-wrap items-center justify-end gap-x-1 px-4 py-2 max-[22rem]:gap-x-0 max-[22rem]:px-3 sm:px-7 sm:py-4 sideways:py-1">
      <div className="mr-auto text-2xl font-semibold tracking-tight max-[22rem]:text-xl">
        {onOpenMenu ? (
          <button
            type="button"
            title={text.menu}
            className="min-h-11 rounded-lg transition-opacity select-none hover:opacity-70"
            onClick={onOpenMenu}
          >
            Songly
          </button>
        ) : (
          'Songly'
        )}
      </div>
      {children}
      <VolumeControl volume={volume} onChange={onChangeVolume} />
      <Button
        look="quiet"
        aria-label={text.settings}
        className="-mr-2.5 min-h-11 px-2.5! py-0! sm:-mr-3 sm:px-3!"
        onClick={onOpenSettings}
      >
        <span className="hidden sm:inline">{text.settings}</span>
        <span className="sm:hidden">
          <SettingsIcon />
        </span>
      </Button>
    </header>
  )
}
