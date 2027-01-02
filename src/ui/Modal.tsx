import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react'

const PLACES = {
  centre: 'm-auto w-[min(26rem,calc(100%-2rem))] animate-pop rounded-4xl',
  side: 'mr-0 ml-auto h-dvh max-h-none w-[min(26rem,100%)] max-w-none animate-slide-in sm:rounded-l-4xl',
}

const openDialogs: (HTMLDialogElement | null)[] = []

type ModalProps = {
  label: string
  describedBy?: string
  place?: keyof typeof PLACES
  onClose: () => void
  onClickOutside?: () => void
  children: ReactNode
}

export function Modal({
  label,
  describedBy,
  place = 'centre',
  onClose,
  onClickOutside,
  children,
}: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const wasPressedOutside = useRef(false)
  const [opener] = useState(() => document.activeElement)
  const [closings, setClosings] = useState(0)

  useEffect(() => {
    return () => {
      if (opener instanceof HTMLElement) {
        opener.focus()
      }
    }
  }, [opener])

  useEffect(() => {
    const opened = dialog.current

    opened?.showModal()
    openDialogs.push(opened)

    return () => {
      openDialogs.splice(openDialogs.indexOf(opened), 1)
    }
  }, [closings])

  // Browsers close a dialog for good after a few cancelled Escapes, so Escape must not reach them.
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape' && openDialogs.at(-1) === dialog.current) {
      event.preventDefault()

      if (!event.repeat) {
        onClose()
      }
    }
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleKey(event)

    addEventListener('keydown', onKeyDown)

    return () => removeEventListener('keydown', onKeyDown)
  }, [])

  function reopenUnlessRemoved() {
    onClose()
    setClosings((count) => count + 1)
  }

  function rememberPress(event: PointerEvent) {
    wasPressedOutside.current = event.target === dialog.current
  }

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      aria-describedby={describedBy}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={reopenUnlessRemoved}
      onPointerDown={rememberPress}
      onClick={(event) =>
        event.target === dialog.current && wasPressedOutside.current && onClickOutside?.()
      }
      className={`bg-raised text-lg text-ink ring-2 ring-line ring-inset ${PLACES[place]}`}
    >
      <div className="flex min-h-full flex-col gap-6 p-6 sm:p-8">{children}</div>
    </dialog>
  )
}
