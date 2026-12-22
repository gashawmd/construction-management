import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { DEMO_ROLES, type DemoRole } from '../app/demoUser'
import { Button } from '../components/ui/Button'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState<DemoRole>('Project Manager')

  return (
    <div className="min-h-screen md:pl-64">
      <Sidebar permissions={new Set(DEMO_ROLES[role])} open={open} onNavigate={() => setOpen(false)} />
      {open && <div className="fixed inset-0 z-10 bg-black/40 md:hidden" onClick={() => setOpen(false)} />}

      <header className="flex items-center justify-between border-b border-outline-variant bg-surface px-6 py-3">
        <Button variant="secondary" className="md:hidden" onClick={() => setOpen(true)}>Menu</Button>
        <label className="ml-auto text-body-sm text-on-surface-variant">
          Preview as{' '}
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as DemoRole)}
            className="rounded-md border border-outline-variant bg-surface px-2 py-1 text-body-md text-on-surface"
          >
            {Object.keys(DEMO_ROLES).map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </header>

      <main className="p-(--page-margin)">
        <Outlet />
      </main>
    </div>
  )
}
