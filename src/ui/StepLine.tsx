import { useId } from 'react'

const DASH_COUNT = 40
const EDGE = 0.06

type StepLineProps<Value> = {
  label: string
  options: readonly Value[]
  value: Value
  describe: (option: Value) => string
  onChange: (option: Value) => void
}

export function StepLine<Value extends number>({
  label,
  options,
  value,
  describe,
  onChange,
}: StepLineProps<Value>) {
  const name = useId()
  const place = (option: Value) => {
    const share = options.indexOf(option) / (options.length - 1)

    return { left: `${(EDGE + share * (1 - 2 * EDGE)) * 100}%` }
  }

  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2">
      <div aria-hidden className="flex justify-between gap-4">
        <span>{label}</span>
        <span className="font-medium tabular-nums">{describe(value)}</span>
      </div>
      <div className="relative h-20">
        <div aria-hidden className="absolute inset-x-0 top-6 flex justify-around">
          {Array.from({ length: DASH_COUNT }, (_, dash) => (
            <i key={dash} className="size-1 rounded-full bg-dot" />
          ))}
        </div>
        {options.map((option) => (
          <label
            key={option}
            style={place(option)}
            className="absolute inset-y-0 grid w-1/6 -translate-x-1/2 cursor-pointer content-start justify-items-center gap-1 rounded-2xl pt-4.5 text-base whitespace-nowrap text-soft select-none hover:text-ink has-focus-visible:outline-3 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={option === value}
              onChange={() => onChange(option)}
            />
            <i className="mt-0.75 mb-1.5 size-2 rounded-full bg-current peer-checked:invisible" />
            <span className="peer-checked:invisible">{describe(option)}</span>
          </label>
        ))}
        <div
          aria-hidden
          style={place(value)}
          className="pointer-events-none absolute top-0 h-13 w-1 -translate-x-1/2 rounded-full bg-ink transition-[left] duration-300 ease-out"
        />
      </div>
    </div>
  )
}
