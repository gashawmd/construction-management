import { useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { FormField } from '../../components/ui/FormField'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { PageHeader } from '../../components/ui/PageHeader'
import { useToast } from '../../components/ui/toastContext'
import { ApiError, api } from '../../services/apiClient'
import { useAuth } from '../auth/authContext'

type Settings = Record<string, number>

const LABELS: Record<string, string> = {
  'variance.atRisk': 'At risk at variance (-100 to -1)',
  'variance.delayed': 'Delayed at variance (-100 to -1)',
  'attendance.breakHours': 'Unpaid break hours (0 to 8)',
  'price.alertPercent': 'Price increase alert % (1 to 100)',
  'budget.alertPercent': 'Budget alert % (1 to 100)',
  'shortage.windowDays': 'Shortage window days (1 to 90)',
  'workday.normalHours': 'Normal working hours (1 to 24)',
  'reminder.days': 'Reminder days before a deadline (1 to 30)',
  'auth.maxFailedLogins': 'Failed logins before lock (1 to 20)',
  'auth.lockMinutes': 'Lock duration in minutes (1 to 1440)',
}

function SettingsForm({ saved }: { saved: Settings }) {
  const client = useQueryClient()
  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(saved).map(([key, value]) => [key, String(value)])),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setErrors({})
    setMessage('')
    const blank = Object.keys(values).filter((key) => values[key].trim() === '')
    if (blank.length) {
      setErrors(Object.fromEntries(blank.map((key) => [key, 'Enter a number'])))
      return
    }
    const changed = Object.fromEntries(
      Object.entries(values)
        .map(([key, value]) => [key, Number(value)] as const)
        .filter(([key, value]) => value !== saved[key]),
    )
    if (Object.keys(changed).length === 0) {
      setMessage('Nothing to change')
      return
    }
    setSaving(true)
    try {
      await api.put('/settings', changed)
      await client.invalidateQueries({ queryKey: ['settings'] })
      toast('Saved', 'success')
    } catch (error) {
      if (error instanceof ApiError) setErrors((error.fields ?? {}) as Record<string, string>)
      setMessage(error instanceof ApiError ? error.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="max-w-md space-y-4">
      {message && <NoticeBanner tone="error">{message}</NoticeBanner>}
      {Object.keys(values).map((key) => (
        <FormField
          key={key}
          label={LABELS[key] ?? key}
          type="number"
          error={errors[key]}
          value={values[key]}
          onChange={(e) => setValues({ ...values, [key]: e.target.value })}
        />
      ))}
      <Button type="submit" loading={saving}>Save</Button>
    </form>
  )
}

export function SettingsPage() {
  const organization = useAuth().user?.organization
  const query = useQuery({
    queryKey: ['settings', organization?.id],
    queryFn: () => api.get<Settings>('/settings'),
  })

  return (
    <div className="space-y-4">
      <PageHeader title={organization ? 'Organization settings' : 'Platform settings'} />
      {query.error && <NoticeBanner tone="error">{query.error.message}</NoticeBanner>}
      {query.data && <SettingsForm key={query.dataUpdatedAt} saved={query.data} />}
    </div>
  )
}
