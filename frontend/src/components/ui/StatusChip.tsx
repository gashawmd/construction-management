const TONES = {
  neutral: 'bg-surface-container text-on-surface-variant',
  info: 'bg-info-container text-on-info-container',
  warning: 'bg-warning-container text-on-warning-container',
  success: 'bg-success-container text-on-success-container',
  error: 'bg-error-container text-on-error-container',
}

type Tone = keyof typeof TONES

const MATRIX = {
  project: { PLANNING: 'neutral', IN_PROGRESS: 'info', ON_HOLD: 'warning', COMPLETED: 'success', CLOSED: 'success', CANCELLED: 'error' },
  task: { NOT_STARTED: 'neutral', IN_PROGRESS: 'info', ON_HOLD: 'warning', COMPLETED: 'success', CANCELLED: 'error' },
  purchase: { DRAFT: 'neutral', SUBMITTED: 'info', APPROVED: 'info', ORDERED: 'info', PARTIALLY_DELIVERED: 'warning', DELIVERED: 'success', REJECTED: 'error', CANCELLED: 'error' },
  payment: { PENDING: 'neutral', PARTIALLY_PAID: 'warning', PAID: 'success', OVERDUE: 'error' },
  severity: { LOW: 'info', MEDIUM: 'warning', HIGH: 'error' },
  approval: { PENDING: 'warning', UNDER_REVIEW: 'warning', REQUESTED: 'warning', APPROVED: 'success', IMPLEMENTED: 'success', REJECTED: 'error', CANCELLED: 'error' },
  verification: { PENDING: 'warning', VERIFIED: 'success', REJECTED: 'error', INFORMATION_REQUESTED: 'info', SUSPENDED: 'error', ACTIVE: 'success', INACTIVE: 'neutral' },
  attendance: { PRESENT: 'success', LATE: 'warning', ABSENT: 'error', ON_LEAVE: 'info' },
} satisfies Record<string, Record<string, Tone>>

type Props = { domain: keyof typeof MATRIX; value: string }

export function StatusChip({ domain, value }: Props) {
  const tone: Tone = (MATRIX[domain] as Record<string, Tone>)[value] ?? 'neutral'
  const label = value.replaceAll('_', ' ').toLowerCase()
  return <span className={`inline-block rounded-md px-2 py-1 text-label-sm ${TONES[tone]}`}>{label}</span>
}
