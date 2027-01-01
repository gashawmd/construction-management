import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { useToast } from '../../components/ui/toastContext'
import { api } from '../../services/apiClient'
import type { Organization } from './types'

type Decision = 'VERIFIED' | 'REJECTED' | 'INFORMATION_REQUESTED'

export function DecisionForm({ organization, onDone }: { organization: Organization; onDone: () => void }) {
  const client = useQueryClient()
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [missing, setMissing] = useState(false)
  const waiting = ['PENDING', 'INFORMATION_REQUESTED'].includes(organization.status)

  const decide = useMutation({
    mutationFn: (decision: Decision) =>
      api.post(`/organizations/${organization.id}/verification`, {
        decision,
        reason: decision === 'VERIFIED' ? undefined : reason.trim(),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['organizations'] })
      onDone()
      toast('Decision saved', 'success')
    },
  })

  const choose = (decision: Decision) => {
    const needsReason = decision !== 'VERIFIED' && !reason.trim()
    setMissing(needsReason)
    if (!needsReason) decide.mutate(decision)
  }

  return (
    <div className="space-y-4">
      {decide.error && <NoticeBanner tone="error">{decide.error.message}</NoticeBanner>}
      <dl className="space-y-1 text-body-md">
        <dt className="text-label-lg">{organization.name}</dt>
        <dd>{organization.location ?? 'No location'}</dd>
        <dd>{organization.phone ?? 'No phone'}</dd>
        <dd>{organization.email ?? 'No email'}</dd>
      </dl>
      {organization.statusReason && <NoticeBanner>{organization.statusReason}</NoticeBanner>}
      {waiting ? (
        <>
          <label className="block text-label-lg">
            Reason (to reject or request information)
            <textarea rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)}
              className="mt-1 w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md" />
          </label>
          {missing && <p role="alert" className="text-body-sm text-error">Give a reason</p>}
          <div className="flex flex-wrap gap-3">
            <Button loading={decide.isPending} onClick={() => choose('VERIFIED')}>Verify</Button>
            <Button variant="secondary" disabled={decide.isPending}
              onClick={() => choose('INFORMATION_REQUESTED')}>Request information</Button>
            <Button variant="danger" disabled={decide.isPending} onClick={() => choose('REJECTED')}>Reject</Button>
          </div>
        </>
      ) : (
        <p className="text-body-md text-on-surface-variant">This organization has already been decided.</p>
      )}
    </div>
  )
}
