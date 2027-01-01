import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { ApiError, api } from '../../services/apiClient'
import { useAuth } from '../auth/authContext'
import { TemporaryPassword } from './TemporaryPassword'
import type { User } from './types'

export function TemporaryPasswordForm({ user }: { user: User }) {
  const me = useAuth().user
  const [identityCheck, setCheck] = useState('')
  const [adminPassword, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [result, setResult] = useState('')
  if (user.id === me?.id || user.status !== 'ACTIVE') return null

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setMessage('')
    try {
      const data = await api.post<{ temporaryPassword: string }>(`/users/${user.id}/temporary-password`, { identityCheck, adminPassword })
      setResult(data.temporaryPassword)
      setPassword('')
    } catch (error) {
      if (!(error instanceof ApiError)) return setMessage('Something went wrong')
      setMessage(Object.values(error.fields ?? {})[0] as string ?? error.message)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="mt-6 space-y-4 border-t border-outline-variant pt-4">
      <h2 className="text-headline-sm">Reset password</h2>
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      {result && <TemporaryPassword value={result} />}
      <label className="block text-label-lg">
        How did you check who this is?
        <select className="mt-1 block w-full rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md"
          value={identityCheck} onChange={(e) => setCheck(e.target.value)}>
          <option value="">Choose</option>
          <option value="IN_PERSON">In person</option>
          <option value="ID_CARD">ID card</option>
          <option value="PHONE">Phone call</option>
        </select>
      </label>
      <FormField label="Your own password" type="password" autoComplete="current-password" value={adminPassword} onChange={(e) => setPassword(e.target.value)} />
      <Button type="submit" variant="danger">Create temporary password</Button>
    </form>
  )
}
