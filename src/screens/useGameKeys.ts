import { useEffect, useEffectEvent, type RefObject } from 'react'

export function useGameKeys(
  searchInput: RefObject<HTMLInputElement | null>,
  togglePlaying: () => void,
) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    const { key, target } = event

    if (event.defaultPrevented || hasModifier(event) || document.querySelector('dialog[open]')) {
      return
    }

    if (key === ' ') {
      const isTyping = target === searchInput.current && searchInput.current?.value.trim() !== ''

      if (!isTyping && !(target instanceof HTMLButtonElement)) {
        event.preventDefault()

        if (!event.repeat) {
          togglePlaying()
        }
      }
    } else if (key.length === 1) {
      searchInput.current?.focus()
    }
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => handleKey(event)

    addEventListener('keydown', onKeyDown)
    addEventListener('click', releaseClickedButton)

    return () => {
      removeEventListener('keydown', onKeyDown)
      removeEventListener('click', releaseClickedButton)
    }
  }, [])
}

function hasModifier({ ctrlKey, metaKey, altKey }: KeyboardEvent): boolean {
  return ctrlKey || metaKey || altKey
}

function releaseClickedButton({ detail, target }: MouseEvent) {
  const button = target instanceof Element ? target.closest('button') : null
  const isPointerClick = detail > 0

  if (isPointerClick && button && button === document.activeElement) {
    button.blur()
  }
}
