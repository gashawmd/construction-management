type Props<T extends string> = {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedOptions<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-outline-variant bg-surface p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`rounded-sm px-3 py-1 text-label-lg ${option.value === value ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-low'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
