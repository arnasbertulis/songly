import { useEffect, useRef, useState, type ReactNode } from 'react'

const PLACES = {
  centre: 'm-auto w-[min(26rem,calc(100%-2rem))] animate-pop rounded-4xl',
  side: 'mr-0 ml-auto h-dvh max-h-none w-[min(26rem,100%)] max-w-none animate-slide-in sm:rounded-l-4xl',
}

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

  const [opener] = useState(() => document.activeElement)

  useEffect(() => {
    dialog.current?.showModal()

    return () => {
      if (opener instanceof HTMLElement) {
        opener.focus()
      }
    }
  }, [opener])

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      aria-describedby={describedBy}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && onClickOutside?.()}
      className={`bg-raised text-lg text-ink ring-2 ring-line ring-inset ${PLACES[place]}`}
    >
      <div className="flex min-h-full flex-col gap-6 p-6 sm:p-8">{children}</div>
    </dialog>
  )
}
