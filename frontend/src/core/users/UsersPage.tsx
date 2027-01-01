import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Drawer } from '../../components/ui/Drawer'
import { FilterBar } from '../../components/ui/FilterBar'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatusChip } from '../../components/ui/StatusChip'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { api } from '../../services/apiClient'
import { CreateUserForm } from './CreateUserForm'
import { EditUserForm } from './EditUserForm'
import { TemporaryPasswordForm } from './TemporaryPasswordForm'
import type { Role, User } from './types'

const select = 'rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md'

export function UsersPage() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)

  const users = usePaginatedQuery<User>('users', '/users', {
    search: search || undefined,
    role: role || undefined,
    status: status || undefined,
  })
  const roles = useQuery({ queryKey: ['roles'], queryFn: () => api.list<Role>('/roles', { pageSize: 100 }) })
  const roleList = roles.data?.data ?? []
  const nameOf = (code: string) => roleList.find((r) => r.code === code)?.name ?? code

  const columns: Column<User>[] = [
    { key: 'name', header: 'Name', render: (u) => u.fullName },
    { key: 'login', header: 'Email or username', render: (u) => u.email ?? u.username },
    { key: 'roles', header: 'Roles', render: (u) => u.roles.map(nameOf).join(', ') || 'No role' },
    { key: 'status', header: 'Status', render: (u) => <StatusChip domain="verification" value={u.status} /> },
    { key: 'action', header: '', render: (u) => <Button variant="secondary" onClick={() => setEditing(u)}>Manage</Button> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Users & Roles" action={<Button onClick={() => setAdding(true)}>Add user</Button>} />
      <FilterBar search={search} onSearch={setSearch} placeholder="Search name, email or username">
        <select aria-label="Role" className={select} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          {roleList.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
        </select>
        <select aria-label="Status" className={select} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </FilterBar>
      <DataTable
        columns={columns}
        rows={users.data?.data ?? []}
        rowKey={(u) => u.id}
        loading={users.isPending}
        error={users.error?.message}
        emptyTitle="No users found"
        page={users.page}
        totalPages={users.data?.meta.totalPages}
        onPageChange={users.setPage}
      />
      <Drawer open={adding} title="Add user" onClose={() => setAdding(false)}>
        {adding && <CreateUserForm roles={roleList} onDone={() => setAdding(false)} />}
      </Drawer>
      <Drawer open={editing !== null} title="Manage user" onClose={() => setEditing(null)}>
        {editing && (
          <>
            <EditUserForm key={editing.id} user={editing} roles={roleList} onDone={() => setEditing(null)} />
            <TemporaryPasswordForm key={`reset-${editing.id}`} user={editing} />
          </>
        )}
      </Drawer>
    </div>
  )
}
