import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button } from '../components/ui/Button'
import { DataTable } from '../components/ui/DataTable'
import { FormField } from '../components/ui/FormField'
import { StatusChip } from '../components/ui/StatusChip'

afterEach(cleanup)

const columns = [{ key: 'name', header: 'Name', render: (r: { name: string }) => r.name }]
const rows = [{ name: 'Bole Road' }]

describe('shared components', () => {
  it('Button cannot be clicked while loading', () => {
    const onClick = vi.fn()
    render(<Button loading onClick={onClick}>Save</Button>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('StatusChip shows a readable label', () => {
    render(<StatusChip domain="project" value="IN_PROGRESS" />)
    expect(screen.getByText('in progress')).toBeTruthy()
  })

  it('FormField links the error to the input', () => {
    render(<FormField label="Code" error="Code is required" />)
    expect(screen.getByLabelText('Code').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText('Code is required')).toBeTruthy()
  })

  it('DataTable shows the empty state', () => {
    render(<DataTable columns={columns} rows={[]} rowKey={(r) => r.name} emptyTitle="No projects" />)
    expect(screen.getByText('No projects')).toBeTruthy()
  })

  it('DataTable changes page', () => {
    const onPageChange = vi.fn()
    render(<DataTable columns={columns} rows={rows} rowKey={(r) => r.name} page={1} totalPages={3} onPageChange={onPageChange} />)
    fireEvent.click(screen.getByText('Next'))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })
})
