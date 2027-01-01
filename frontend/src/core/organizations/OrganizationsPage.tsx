import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Drawer } from '../../components/ui/Drawer'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatusChip } from '../../components/ui/StatusChip'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { DecisionForm } from './DecisionForm'
import type { Organization } from './types'

const STATUSES = ['PENDING', 'INFORMATION_REQUESTED', 'VERIFIED', 'REJECTED', 'SUSPENDED']

export function OrganizationsPage() {
  const [status, setStatus] = useState('PENDING')
  const [selected, setSelected] = useState<Organization | null>(null)
  const list = usePaginatedQuery<Organization>('organizations', '/organizations', { status: status || undefined })

  const columns: Column<Organization>[] = [
    { key: 'name', header: 'Name', render: (o) => o.name },
    { key: 'location', header: 'Location', render: (o) => o.location ?? '—' },
    { key: 'status', header: 'Status', render: (o) => <StatusChip domain="verification" value={o.status} /> },
    { key: 'action', header: '', render: (o) => <Button variant="secondary" onClick={() => setSelected(o)}>Review</Button> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Organizations" subtitle="Verify contractor registrations" />
      <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}
        className="rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md">
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ').toLowerCase()}</option>)}
      </select>
      <DataTable
        columns={columns}
        rows={list.data?.data ?? []}
        rowKey={(o) => o.id}
        loading={list.isPending}
        error={list.error?.message}
        emptyTitle="No organizations"
        page={list.page}
        totalPages={list.data?.meta.totalPages}
        onPageChange={list.setPage}
      />
      <Drawer open={selected !== null} title="Review organization" onClose={() => setSelected(null)}>
        {selected && <DecisionForm key={selected.id} organization={selected} onDone={() => setSelected(null)} />}
      </Drawer>
    </div>
  )
}
