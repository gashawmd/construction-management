import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Drawer } from '../../components/ui/Drawer'
import { PageHeader } from '../../components/ui/PageHeader'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'

type Entry = {
  id: string
  createdAt: string
  userId: string | null
  userName: string | null
  action: string
  entityType: string
  entityId: string
  before: unknown
  after: unknown
}

const input = 'rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md'
const EMPTY = { action: '', entityType: '', entityId: '', userId: '', from: '', to: '' }
const time = (value: string) => new Date(value).toLocaleString('en-GB', { timeZone: 'Africa/Addis_Ababa' })

export function AuditPage() {
  const [filters, setFilters] = useState(EMPTY)
  const [selected, setSelected] = useState<Entry | null>(null)
  const params = Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, value.trim() || undefined]))
  const log = usePaginatedQuery<Entry>('audit', '/audit-logs', params)
  const change = (next: Partial<typeof EMPTY>) => {
    setFilters({ ...filters, ...next })
    log.setPage(1)
  }

  const columns: Column<Entry>[] = [
    { key: 'time', header: 'Time (EAT)', render: (e) => time(e.createdAt) },
    {
      key: 'user', header: 'User',
      render: (e) => e.userId
        ? <button className="underline" onClick={() => change({ userId: e.userId! })}>{e.userName ?? 'Unknown'}</button>
        : 'System',
    },
    { key: 'action', header: 'Action', render: (e) => e.action },
    { key: 'record', header: 'Record', render: (e) => e.entityType },
    {
      key: 'buttons', header: '',
      render: (e) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setSelected(e)}>Details</Button>
          <Button variant="secondary" onClick={() => change({ ...EMPTY, entityType: e.entityType, entityId: e.entityId })}>History</Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Audit Log" action={<Button variant="secondary" onClick={() => change(EMPTY)}>Clear filters</Button>} />
      <div className="flex flex-wrap items-center gap-3">
        <input className={input} aria-label="Action" placeholder="Exact action, e.g. settings.update"
          value={filters.action} onChange={(e) => change({ action: e.target.value })} />
        <input className={input} aria-label="Record type" placeholder="Record type, e.g. User"
          value={filters.entityType} onChange={(e) => change({ entityType: e.target.value })} />
        <label>From <input className={input} type="date" value={filters.from} onChange={(e) => change({ from: e.target.value })} /></label>
        <label>To <input className={input} type="date" value={filters.to} onChange={(e) => change({ to: e.target.value })} /></label>
      </div>
      <DataTable
        columns={columns}
        rows={log.data?.data ?? []}
        rowKey={(e) => e.id}
        loading={log.isPending}
        error={log.error?.message}
        emptyTitle="No entries found"
        page={log.page}
        totalPages={log.data?.meta.totalPages}
        onPageChange={log.setPage}
      />
      <Drawer open={selected !== null} title="Change details" onClose={() => setSelected(null)}>
        {selected && (
          <pre className="whitespace-pre-wrap break-all text-body-sm">
            {JSON.stringify({ before: selected.before, after: selected.after }, null, 2)}
          </pre>
        )}
      </Drawer>
    </div>
  )
}
