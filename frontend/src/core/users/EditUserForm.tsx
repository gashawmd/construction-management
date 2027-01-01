import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { useToast } from '../../components/ui/toastContext'
import { api } from '../../services/apiClient'
import { RoleChecks } from './RoleChecks'
import type { Role, User } from './types'

export function EditUserForm({ user, roles, onDone }: { user: User; roles: Role[]; onDone: () => void }) {
  const client = useQueryClient()
  const toast = useToast()
  const [fullName, setFullName] = useState(user.fullName)
  const [selected, setSelected] = useState(user.roles)

  const save = useMutation({
    mutationFn: async (status?: 'ACTIVE' | 'INACTIVE') => {
      if (status) return api.patch(`/users/${user.id}`, { status })
      // Only the changes are sent, so other roles are never replaced.
      const add = selected.filter((c) => !user.roles.includes(c))
      const remove = user.roles.filter((c) => !selected.includes(c))
      if (add.length || remove.length) await api.post(`/users/${user.id}/roles`, { add, remove })
      if (fullName.trim() !== user.fullName) await api.patch(`/users/${user.id}`, { fullName })
    },
    onSuccess: () => {
      onDone()
      toast('Saved', 'success')
    },
    onSettled: async () => {
      await client.invalidateQueries({ queryKey: ['users'] })
      await client.invalidateQueries({ queryKey: ['me'] })
    },
  })

  return (
    <div className="space-y-4">
      {save.error && <NoticeBanner tone="error">{save.error.message}</NoticeBanner>}
      <p className="text-body-md text-on-surface-variant">{user.email ?? user.username}</p>
      <FormField label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      <RoleChecks roles={roles} selected={selected} onChange={setSelected} />
      <div className="flex flex-wrap justify-between gap-3">
        <Button loading={save.isPending} onClick={() => save.mutate(undefined)}>Save</Button>
        {user.status === 'ACTIVE' ? (
          <Button variant="danger" disabled={save.isPending}
            onClick={() => window.confirm(`Deactivate ${user.fullName}?`) && save.mutate('INACTIVE')}>
            Deactivate
          </Button>
        ) : (
          <Button variant="secondary" disabled={save.isPending} onClick={() => save.mutate('ACTIVE')}>
            Reactivate
          </Button>
        )}
      </div>
    </div>
  )
}
