'use client'
import { boolColumn, textColumn } from '@/app/shared/_components/table/DataTableColumnBuilders'
import { deleteProject, saveProject } from '../server'
import { ActionButton } from '@/app/shared/_components/ActionButton'
import { Checkbox } from '@/app/shared/_components/form/Checkbox'
import { DataTable } from '@/app/shared/_components/table/DataTable'
import { Input } from '@/app/shared/_components/form/Input'
import type { Project } from '@/app/cash/_data/Project'
import { Sidebar } from '@/app/shared/_components/sidebar/Sidebar'
import { v4 as randomUUID } from 'uuid'
import { useListState } from '@/app/shared/_helper/ListState'
import { useSidebar } from '@/app/shared/_components/sidebar/SidebarContext'
import { useState } from 'react'

export interface CashProps {
  projects?: Project[]
}

const columns = [
  textColumn('name', { header: 'Name' }),
  textColumn('owner_email', { header: 'Owner', style: { overflow: 'clip' } }),
  boolColumn('archived', { header: 'Archived' }),
]

export function Cash({ projects: projectsIn = NO_PROJECTS }: CashProps) {
  const [id, setId] = useState(randomUUID())
  const [name, setName] = useState('')
  const [archived, setArchived] = useState(false)
  const [ownerEmail, setOwnerEmail] = useState('')
  const [projects, addProject, removeProject] = useListState<Project>(projectsIn)
  const [title, setTitle] = useState<string>('New Project')
  const [sidebarId, openSidebar] = useSidebar()
  const [noDelete, setNoDelete] = useState(false)

  function showProject(project?: Project) {
    setId(project?.id ?? randomUUID())
    setName(project?.name ?? '')
    setOwnerEmail(project?.owner_email ?? '')
    setArchived(project?.archived ?? false)
    setTitle(project ? project.name : 'New Project')
    setNoDelete(!project)
    openSidebar()
  }

  return (
    <>
      <ActionButton
        onClick={() => {
          showProject()
        }}
      >
        Add Project
      </ActionButton>
      <DataTable
        columns={columns}
        initialSortingOrder={[{ direction: 'ASC', key: 'name' }]}
        data={projects}
        onRowClick={project => {
          showProject(project)
        }}
      />
      <Sidebar
        id={sidebarId}
        title={title}
        type="Project"
        onSave={async () => saveProject({ archived, id, name, owner_email: ownerEmail })}
        onAfterSave={addProject}
        onDelete={async () => deleteProject(id)}
        onAfterDelete={() => {
          removeProject(id)
        }}
        noDelete={noDelete}
      >
        <Input
          type="text"
          label="Name"
          required
          value={name}
          onChange={e => {
            setName(e.target.value)
          }}
        />
        <Input
          type="text"
          label="Owner Email"
          required
          value={ownerEmail}
          onChange={e => {
            setOwnerEmail(e.target.value)
          }}
        />
        <Checkbox
          label="Archived"
          checked={archived}
          onChange={e => {
            setArchived(e.target.checked)
          }}
        />
      </Sidebar>
    </>
  )
}

const NO_PROJECTS: NonNullable<CashProps['projects']> = []
