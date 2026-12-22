import { useId, type ComponentProps } from 'react'

type Props = ComponentProps<'input'> & { label: string; error?: string }

export function FormField({ label, error, className = '', ...rest }: Props) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-label-lg">{label}</label>
      <input
        {...rest}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-md border bg-surface px-3 py-2 text-body-md focus-visible:outline-2 focus-visible:outline-primary ${error ? 'border-error' : 'border-outline-variant'} ${className}`}
      />
      {error && <p id={`${id}-error`} className="mt-1 text-body-sm text-error">{error}</p>}
    </div>
  )
}
