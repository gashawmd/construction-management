import { useState } from 'react'
import { PreviewExtras } from './PreviewExtras'
import { Button } from '../components/ui/Button'
import { Drawer } from '../components/ui/Drawer'
import { KpiCard } from '../components/ui/KpiCard'
import { NoticeBanner } from '../components/ui/NoticeBanner'
import { useToast } from '../components/ui/toastContext'

// Development only: open /preview to check shared components.
export function PreviewPage() {
  const [open, setOpen] = useState(false)
  const toast = useToast()

  return (
    <div className="space-y-4">
      <h1 className="text-headline-lg">Component preview</h1>
      <NoticeBanner tone="warning">Two tasks are behind schedule.</NoticeBanner>
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Active projects" value={4} hint="1 on hold" />
        <KpiCard label="Workers on site" value={38} />
        <KpiCard label="Budget used" value="62%" loading />
      </div>
      <div className="flex gap-2">
        <Button onClick={() => setOpen(true)}>Open drawer</Button>
        <Button variant="secondary" onClick={() => toast('Saved successfully', 'success')}>Show toast</Button>
      </div>
      <PreviewExtras />
      <Drawer open={open} title="Worker details" onClose={() => setOpen(false)}>
        <p className="text-body-md">Details of the selected record appear here.</p>
      </Drawer>
    </div>
  )
}
