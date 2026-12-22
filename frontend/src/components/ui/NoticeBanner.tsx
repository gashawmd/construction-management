import type { ReactNode } from 'react'

const TONES = {
  info: 'bg-info-container text-on-info-container',
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-error-container text-on-error-container',
}

type Props = { tone?: keyof typeof TONES; children: ReactNode }

export function NoticeBanner({ tone = 'info', children }: Props) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-md p-4 text-body-md ${TONES[tone]}`}>
      {children}
    </div>
  )
}
