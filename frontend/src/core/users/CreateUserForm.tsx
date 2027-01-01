import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { api } from '../../services/apiClient'
import { applyServerError } from '../auth/formErrors'
import { RoleChecks } from './RoleChecks'
import { TemporaryPassword } from './TemporaryPassword'
import type { Role } from './types'

const schema = z.object({
  fullName: z.string().trim().min(1, 'Enter the name'),
  email: z.email('Enter a valid email').optional(),
  username: z.string().trim().regex(/^[a-z0-9][a-z0-9._-]{2,29}$/i, 'Use 3-30 letters, numbers, dots or dashes').optional(),
}).refine((v) => v.email || v.username, { path: ['username'], message: 'Give a username or an email' })
type Values = z.infer<typeof schema>
const blank = { setValueAs: (v: string) => v || undefined }

export function CreateUserForm({ roles, onDone }: { roles: Role[]; onDone: () => void }) {
  const client = useQueryClient()
  const [selected, setSelected] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [temporary, setTemporary] = useState('')
  const { register, handleSubmit, setError, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  const submit = handleSubmit(async (values) => {
    setMessage('')
    try {
      const data = await api.post<{ temporaryPassword: string }>('/users', { ...values, roles: selected })
      setTemporary(data.temporaryPassword)
      await client.invalidateQueries({ queryKey: ['users'] })
    } catch (error) {
      setMessage(applyServerError(error, setError))
    }
  })

  if (temporary) {
    return (
      <div className="space-y-4">
        <TemporaryPassword value={temporary} />
        <Button onClick={onDone}>Done</Button>
      </div>
    )
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      <FormField label="Full name" error={formState.errors.fullName?.message} {...register('fullName')} />
      <FormField label="Username or employee ID" error={formState.errors.username?.message} {...register('username', blank)} />
      <FormField label="Email (optional)" type="email" error={formState.errors.email?.message} {...register('email', blank)} />
      <RoleChecks roles={roles} selected={selected} onChange={setSelected} />
      <Button type="submit" loading={formState.isSubmitting}>Create user</Button>
    </form>
  )
}
