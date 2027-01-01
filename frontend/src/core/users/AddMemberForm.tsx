import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { useToast } from '../../components/ui/toastContext'
import { api } from '../../services/apiClient'
import { DUTIES, ROLE_NAMES } from './roleNames'

type Option = { id: string; fullName: string; roles: string[] }

export function AddMemberForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const client = useQueryClient()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [user, setUser] = useState<Option | null>(null)
  const [duties, setDuties] = useState<string[]>([])
  const users = useQuery({
    queryKey: ['user-options', search],
    queryFn: () => api.list<Option>('/user-options', { search: search || undefined, pageSize: 100 }),
  })

  const add = useMutation({
    mutationFn: () => api.post(`/projects/${projectId}/members`, { userId: user?.id, responsibilities: duties }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['members'] })
      onDone()
      toast('Member saved', 'success')
    },
  })

  return (
    <div className="space-y-4">
      {add.error && <NoticeBanner tone="error">{add.error.message}</NoticeBanner>}
      {users.error && <NoticeBanner tone="error">{users.error.message}</NoticeBanner>}
      <FormField label="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
      <select aria-label="User" value={user?.id ?? ''}
        className="w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md"
        onChange={(e) => {
          setUser(users.data?.data.find((u) => u.id === e.target.value) ?? null)
          setDuties([])
        }}>
        <option value="">Choose a user</option>
        {users.data?.data.map((u) => (
          <option key={u.id} value={u.id}>
            {u.fullName} ({u.roles.map((r) => ROLE_NAMES[r] ?? r).join(', ') || 'No role'})
          </option>
        ))}
      </select>
      <fieldset>
        <legend className="mb-1 text-label-lg">Responsibilities (optional)</legend>
        {Object.entries(DUTIES).map(([code, name]) => (
          <label key={code} className="flex items-center gap-2 py-1 text-body-md">
            <input type="checkbox" checked={duties.includes(code)}
              disabled={code === 'PROJECT_MANAGER' && !user?.roles.includes('PM')}
              onChange={(e) => setDuties(e.target.checked ? [...duties, code] : duties.filter((d) => d !== code))} />
            {name}
          </label>
        ))}
        <p className="text-body-sm text-on-surface-variant">
          Naming a Project Manager replaces the current one.
        </p>
      </fieldset>
      <Button disabled={!user} loading={add.isPending} onClick={() => add.mutate()}>Add</Button>
    </div>
  )
}
