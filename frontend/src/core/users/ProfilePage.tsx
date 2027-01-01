import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { PageHeader } from '../../components/ui/PageHeader'
import { useToast } from '../../components/ui/toastContext'
import { ApiError, api } from '../../services/apiClient'
import { useAuth } from '../auth/authContext'

export function ProfilePage() {
  const { user } = useAuth()
  const client = useQueryClient()
  const toast = useToast()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [currentPassword, setCurrent] = useState('')
  const [newPassword, setNew] = useState('')
  const [repeat, setRepeat] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setErrors({})
    setMessage('')
    const name = fullName.trim()
    if (!name) return setErrors({ fullName: 'Enter your name' })
    if (newPassword !== repeat) return setErrors({ repeat: 'Passwords do not match' })
    const body = {
      ...(name !== user?.fullName && { fullName: name }),
      ...(newPassword && { currentPassword, newPassword }),
    }
    if (Object.keys(body).length === 0) return setMessage('Nothing to change')
    setSaving(true)
    try {
      await api.patch('/me', body)
      // A new password ends every session.
      if (newPassword) return window.location.assign('/login')
      await client.invalidateQueries({ queryKey: ['me'] })
      toast('Saved', 'success')
    } catch (error) {
      if (error instanceof ApiError) setErrors((error.fields ?? {}) as Record<string, string>)
      setMessage(error instanceof ApiError ? error.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="My profile" />
      <form noValidate onSubmit={submit} className="max-w-md space-y-4">
        {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
        <FormField label="Full name" error={errors.fullName} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <p className="text-body-sm text-on-surface-variant">Leave the password fields empty to keep your password. After a change you must log in again.</p>
        <FormField label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword} value={currentPassword} onChange={(e) => setCurrent(e.target.value)} />
        <FormField label="New password" type="password" autoComplete="new-password" error={errors.newPassword} value={newPassword} onChange={(e) => setNew(e.target.value)} />
        <FormField label="Repeat new password" type="password" autoComplete="new-password" error={errors.repeat} value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        <Button type="submit" loading={saving}>Save</Button>
      </form>
    </div>
  )
}
