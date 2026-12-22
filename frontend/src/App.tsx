import { useState } from 'react'
import { Button } from './components/ui/Button'
import { DataTable } from './components/ui/DataTable'
import { FormField } from './components/ui/FormField'
import { ConfirmModal } from './components/ui/Modal'
import { StatusChip } from './components/ui/StatusChip'

const rows = [
  { id: '1', name: 'Bole Road', status: 'IN_PROGRESS' },
  { id: '2', name: 'Demo Tower', status: 'PLANNING' },
]

// Temporary preview page. The layout step replaces it.
function App() {
  const [open, setOpen] = useState(false)

  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-headline-xl text-primary">Shared components</h1>
      <FormField label="Project name" placeholder="Type a name" />
      <FormField label="Project code" defaultValue="" error="Code is required" />
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          { key: 'name', header: 'Project', render: (r) => r.name },
          { key: 'status', header: 'Status', render: (r) => <StatusChip domain="project" value={r.status} /> },
        ]}
      />
      <Button variant="danger" onClick={() => setOpen(true)}>Delete project</Button>
      <ConfirmModal
        open={open}
        danger
        title="Delete project?"
        message="This is only a preview. Nothing will be deleted."
        confirmLabel="Delete"
        onConfirm={() => setOpen(false)}
        onCancel={() => setOpen(false)}
      />
    </main>
  )
}

export default App
