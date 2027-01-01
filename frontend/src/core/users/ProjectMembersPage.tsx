import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { DataTable, type Column } from '../../components/ui/DataTable'
import { Drawer } from '../../components/ui/Drawer'
import { EmptyState } from '../../components/ui/EmptyState'
import { NoticeBanner } from '../../components/ui/NoticeBanner'
import { PageHeader } from '../../components/ui/PageHeader'
import { usePaginatedQuery } from '../../hooks/usePaginatedQuery'
import { api } from '../../services/apiClient'
import { AddMemberForm } from './AddMemberForm'
import { DUTIES, ROLE_NAMES } from './roleNames'

type Member = { userId: string; fullName: string; roles: string[]; responsibilities: string[] }

function MemberTable({ projectId }: { projectId: string }) {
  const client = useQueryClient()
  const list = usePaginatedQuery<Member>('members', `/projects/${projectId}/members`)
  const remove = useMutation({
    mutationFn: (params: { userId: string; responsibility?: string }) =>
      api.delete(`/projects/${projectId}/members`, params),
    onSettled: () => client.invalidateQueries({ queryKey: ['members'] }),
  })

  const columns: Column<Member>[] = [
    { key: 'name', header: 'Name', render: (m) => m.fullName },
    { key: 'roles', header: 'Roles', render: (m) => m.roles.map((r) => ROLE_NAMES[r] ?? r).join(', ') },
    {
      key: 'duties', header: 'Responsibilities',
      render: (m) =>
        m.responsibilities.map((d) => (
          <button key={d} type="button" className="mr-2 rounded-md border border-outline-variant px-2 py-1"
            aria-label={`Remove ${DUTIES[d]} from ${m.fullName}`}
            onClick={() => window.confirm(`Remove this responsibility from ${m.fullName}?`)
              && remove.mutate({ userId: m.userId, responsibility: d })}>
            {DUTIES[d]} ×
          </button>
        )),
    },
    {
      key: 'action', header: '',
      render: (m) => (
        <Button variant="danger" disabled={remove.isPending}
          onClick={() => window.confirm(`Remove ${m.fullName} from the project?`)
            && remove.mutate({ userId: m.userId })}>
          Remove
        </Button>
      ),
    },
  ]

  return (
    <>
      {remove.error && <NoticeBanner tone="error">{remove.error.message}</NoticeBanner>}
      <DataTable columns={columns} rows={list.data?.data ?? []} rowKey={(m) => m.userId}
        loading={list.isPending} error={list.error?.message} emptyTitle="No members yet"
        page={list.page} totalPages={list.data?.meta.totalPages} onPageChange={list.setPage} />
    </>
  )
}

export function ProjectMembersPage() {
  const [chosen, setChosen] = useState('')
  const [adding, setAdding] = useState(false)
  const projects = useQuery({
    queryKey: ['project-options'],
    queryFn: () => api.list<{ id: string; name: string }>('/project-options', { pageSize: 100 }),
  })
  const projectId = chosen || projects.data?.data[0]?.id

  return (
    <div className="space-y-4">
      <PageHeader title="Project Members"
        action={<Button disabled={!projectId} onClick={() => setAdding(true)}>Add member</Button>} />
      {projects.error && <NoticeBanner tone="error">{projects.error.message}</NoticeBanner>}
      <select aria-label="Project" value={projectId ?? ''} onChange={(e) => setChosen(e.target.value)}
        className="rounded-md border border-outline-variant bg-surface px-3 py-2 text-body-md">
        {projects.data?.data.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      {projectId ? <MemberTable key={projectId} projectId={projectId} /> : <EmptyState title="No projects yet" />}
      <Drawer open={adding} title="Add member" onClose={() => setAdding(false)}>
        {adding && projectId && <AddMemberForm projectId={projectId} onDone={() => setAdding(false)} />}
      </Drawer>
    </div>
  )
}
