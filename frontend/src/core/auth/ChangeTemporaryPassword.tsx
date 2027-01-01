import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { ApiError, api } from '../../services/apiClient'
import { AuthCard } from './AuthCard'
import { useAuth } from './authContext'

export function ChangeTemporaryPassword() {
  const { logout } = useAuth()
  const [currentPassword, setCurrent] = useState('')
  const [newPassword, setNew] = useState('')
  const [repeat, setRepeat] = useState('')
  const [message, setMessage] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (newPassword !== repeat) return setMessage('Passwords do not match')
    try {
      await api.patch('/me', { currentPassword, newPassword })
      window.location.assign('/login')
    } catch (error) {
      if (!(error instanceof ApiError)) return setMessage('Something went wrong')
      setMessage(Object.values(error.fields ?? {})[0] as string ?? error.message)
    }
  }

  return (
    <AuthCard title="Change your password" note="You must replace the temporary password before you continue.">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      <form noValidate onSubmit={submit} className="space-y-4">
        <FormField label="Temporary password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} />
        <FormField label="New password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNew(e.target.value)} />
        <FormField label="Repeat new password" type="password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        <Button type="submit" className="w-full">Change password</Button>
      </form>
      <Button variant="secondary" onClick={() => void logout()}>Log out</Button>
    </AuthCard>
  )
}
