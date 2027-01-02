import { useId } from 'react'

type ChoiceGroupProps<Value> = {
  label: string
  options: readonly Value[]
  value: Value
  describe: (option: Value) => string
  onChange: (option: Value) => void
}

export function ChoiceGroup<Value extends string | number>({
  label,
  options,
  value,
  describe,
  onChange,
}: ChoiceGroupProps<Value>) {
  const name = useId()

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"
    >
      <span aria-hidden>{label}</span>
      <div className="-mx-3 flex">
        {options.map((option) => (
          <label
            key={option}
            data-label={describe(option)}
            className="room-for-bold relative cursor-pointer rounded-full px-3 py-1 text-center whitespace-nowrap text-soft transition-colors select-none hover:text-ink has-checked:bg-accent has-checked:font-medium has-checked:text-on-accent has-focus-visible:outline-3 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option === value}
              onChange={() => onChange(option)}
            />
            {describe(option)}
          </label>
        ))}
      </div>
    </div>
  )
}
