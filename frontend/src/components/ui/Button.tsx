import type { ButtonHTMLAttributes } from 'react'

const VARIANTS = {
  primary: 'bg-primary text-on-primary hover:bg-on-primary-container',
  secondary: 'border border-outline-variant bg-surface text-on-surface hover:bg-surface-low',
  danger: 'bg-error text-on-primary hover:bg-on-error-container',
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANTS
  loading?: boolean
}

export function Button({ variant = 'primary', loading = false, disabled, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading}
      className={`rounded-md px-4 py-2 text-label-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    >
      {loading ? 'Please wait…' : children}
    </button>
  )
}
