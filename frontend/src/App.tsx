import { Button } from './components/ui/Button'
import { EmptyState } from './components/ui/EmptyState'
import { StatusChip } from './components/ui/StatusChip'

// Temporary preview page. The layout step replaces it.
function App() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-headline-xl text-primary">Shared components</h1>
      <div className="flex gap-2">
        <Button>Save</Button>
        <Button variant="secondary">Cancel</Button>
        <Button variant="danger">Delete</Button>
        <Button loading>Saving</Button>
      </div>
      <div className="flex gap-2">
        <StatusChip domain="project" value="IN_PROGRESS" />
        <StatusChip domain="payment" value="OVERDUE" />
        <StatusChip domain="attendance" value="PRESENT" />
      </div>
      <EmptyState title="No projects yet" message="Projects you can access will appear here." action={<Button>New project</Button>} />
    </main>
  )
}

export default App
