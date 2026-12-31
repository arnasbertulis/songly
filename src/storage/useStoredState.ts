import { useState } from 'react'

export function useStoredState<Value>(
  key: string,
  defaultValue: Value,
  isValid: (value: unknown) => boolean,
): [Value, (value: Value) => void] {
  const [value, setValue] = useState(() => read(key, defaultValue, isValid))

  function store(newValue: Value) {
    setValue(newValue)
    write(key, newValue)
  }

  return [value, store]
}

function read<Value>(
  key: string,
  defaultValue: Value,
  isValid: (value: unknown) => boolean,
): Value {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return isValid(stored) ? (stored as Value) : defaultValue
  } catch {
    return defaultValue
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    console.warn(`Could not save ${key} in this browser`)
  }
}
