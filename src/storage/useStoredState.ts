import { useEffect, useEffectEvent, useRef, useState } from 'react'

/** Keeps a value in this browser. Updates start from the saved value, because another tab may have changed it. */
export function useStoredState<Value>(
  key: string,
  defaultValue: Value,
  isValid: (value: unknown) => boolean,
): [Value, (update: (current: Value) => Value) => void] {
  const [value, setValue] = useState(() => read<Value>(key, isValid) ?? defaultValue)
  const latest = useRef(value)

  function show(newValue: Value) {
    if (JSON.stringify(newValue) !== JSON.stringify(latest.current)) {
      latest.current = newValue
      setValue(newValue)
    }
  }

  function store(update: (current: Value) => Value) {
    const newValue = update(read<Value>(key, isValid) ?? latest.current)

    show(newValue)
    write(key, newValue)
  }

  const showSaved = useEffectEvent(() => {
    if (!document.hidden) {
      show(read<Value>(key, isValid) ?? latest.current)
    }
  })

  useEffect(() => {
    const onChange = () => showSaved()

    addEventListener('storage', onChange)
    document.addEventListener('visibilitychange', onChange)

    return () => {
      removeEventListener('storage', onChange)
      document.removeEventListener('visibilitychange', onChange)
    }
  }, [])

  return [value, store]
}

function read<Value>(key: string, isValid: (value: unknown) => boolean): Value | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return isValid(stored) ? (stored as Value) : undefined
  } catch {
    return undefined
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    console.warn(`Could not save ${key} in this browser`)
  }
}
