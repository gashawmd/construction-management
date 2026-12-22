import { useState } from 'react'
import { Button } from '../components/ui/Button'
import { FilterBar } from '../components/ui/FilterBar'
import { PageHeader } from '../components/ui/PageHeader'
import { SegmentedOptions } from '../components/ui/SegmentedOptions'
import { useToast } from '../components/ui/toastContext'
import { WarningCard } from '../components/ui/WarningCard'

export function PreviewExtras() {
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'all' | 'open'>('all')
  const toast = useToast()

  return (
    <div className="space-y-4">
      <PageHeader title="Warnings" subtitle="Items that need attention" action={<Button>New item</Button>} />
      <FilterBar search={search} onSearch={setSearch}>
        <SegmentedOptions
          label="Show"
          value={view}
          onChange={setView}
          options={[{ value: 'all', label: 'All' }, { value: 'open', label: 'Open' }]}
        />
      </FilterBar>
      <WarningCard
        severity="HIGH"
        title="Cement shortage"
        message="Stock will not cover next week's tasks."
        onAcknowledge={() => toast('Warning acknowledged', 'success')}
      />
    </div>
  )
}
