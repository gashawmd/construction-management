import { Button } from './Button'
import { StatusChip } from './StatusChip'

type Props = {
  severity: 'LOW' | 'MEDIUM' | 'HIGH'
  title: string
  message: string
  onAcknowledge?: () => void
}

export function WarningCard({ severity, title, message, onAcknowledge }: Props) {
  return (
    <article className="flex items-start justify-between gap-4 rounded-lg border border-outline-variant bg-surface p-4">
      <div>
        <StatusChip domain="severity" value={severity} />
        <h3 className="mt-2 text-headline-sm">{title}</h3>
        <p className="text-body-md text-on-surface-variant">{message}</p>
      </div>
      {onAcknowledge && <Button variant="secondary" onClick={onAcknowledge}>Acknowledge</Button>}
    </article>
  )
}
