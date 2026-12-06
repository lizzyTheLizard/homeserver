import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { deleteProject, loadProjects, saveProject } from './server'
import type { UserSession } from '@/app/shared/auth/session'
import { createOrModifyProject } from '@/app/cash/_data/Project'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { v4 as randomUUID } from 'uuid'
import { transactional } from '@/app/shared/_external/db/access'

// Mock the auth module
vi.mock('@/app/shared/auth/auth', async () => {
  const actual = await vi.importActual('@/app/shared/auth/auth')
  return {
    ...actual,
    getAuthenticatedUserSession: vi.fn(),
  }
})

describe('loadProjects', () => {
  beforeAll(async () =>
    // Clear all projects before starting tests
    transactional(async tx => {
      await tx.query('DELETE FROM project')
    }),
  )

  afterEach(async () => {
    // Clean up all projects after each test
    await transactional(async tx => {
      await tx.query('DELETE FROM project')
    })
  })

  test('Empty projects list', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const result = await loadProjects()

    expect(result).toEqual([])
  })

  test('Load projects for user', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project1 = { archived: false, id: randomUUID(), name: 'Project Alpha', owner_email: task.id }
    const project2 = { archived: false, id: randomUUID(), name: 'Project Beta', owner_email: task.id }
    const project3 = { archived: false, id: randomUUID(), name: 'Project Gamma', owner_email: task.id }
    await transactional(async tx => {
      await createOrModifyProject(tx, project1)
      await createOrModifyProject(tx, project2)
      await createOrModifyProject(tx, project3)
    })

    const result = await loadProjects()

    expect(result).toHaveLength(3)
    expect(result.map(p => p.name).sort()).toEqual(['Project Alpha', 'Project Beta', 'Project Gamma'])
    expect(result.every(p => p.owner_email === task.id)).toBe(true)
  })

  test('Load projects includes archived projects', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project1 = { archived: false, id: randomUUID(), name: 'Active Project', owner_email: task.id }
    const project2 = { archived: true, id: randomUUID(), name: 'Archived Project', owner_email: task.id }
    await transactional(async tx => {
      await createOrModifyProject(tx, project1)
      await createOrModifyProject(tx, project2)
    })

    const result = await loadProjects()

    expect(result).toHaveLength(2)
    expect(result.find(p => p.name === 'Active Project')?.archived).toBe(false)
    expect(result.find(p => p.name === 'Archived Project')?.archived).toBe(true)
  })

  test('Load projects for all users', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const ownProject = { archived: false, id: randomUUID(), name: 'My Project', owner_email: task.id }
    const otherProject = { archived: false, id: randomUUID(), name: 'Other Project', owner_email: 'other-user-id' }
    await transactional(async tx => {
      await createOrModifyProject(tx, ownProject)
      await createOrModifyProject(tx, otherProject)
    })

    const result = await loadProjects()

    expect(result).toEqual([
      {
        archived: false,
        created_at: expect.any(String) as string,
        id: ownProject.id,
        name: ownProject.name,
        owner_email: task.id,
        updated_at: expect.any(String) as string,
      },
      {
        archived: false,
        created_at: expect.any(String) as string,
        id: otherProject.id,
        name: otherProject.name,
        owner_email: 'other-user-id',
        updated_at: expect.any(String) as string,
      },
    ])
  })

  test('Returns all project fields', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    const result = await loadProjects()

    expect(result).toEqual([
      {
        archived: false,
        created_at: expect.any(String) as string,
        id: project.id,
        name: project.name,
        owner_email: task.id,
        updated_at: expect.any(String) as string,
      },
    ])
  })
})

describe('saveProject', () => {
  afterEach(async () => {
    // Clean up all projects after each test
    await transactional(async tx => {
      await tx.query('DELETE FROM project')
    })
  })

  test('Create a new project', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const projectInput = { archived: false, id: randomUUID(), name: 'New Project', owner_email: task.id }
    const response = await saveProject(projectInput)

    if (!response.success) throw new Error('Expected success response')
    expect(response.data).toEqual(expect.objectContaining(projectInput))
  })

  test('Update an existing project', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const projectId = randomUUID()
    const originalProject = { archived: false, id: projectId, name: 'Original Name', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, originalProject))

    const updatedProject = { archived: true, id: projectId, name: 'Updated Name', owner_email: task.id }
    const response = await saveProject(updatedProject)

    if (!response.success) throw new Error('Expected success response')
    expect(response.data).toEqual(expect.objectContaining(updatedProject))
  })

  test('Requires admin authentication', async ({ task }) => {
    vi.mocked(getAuthenticatedUserSession).mockRejectedValue(new Error('Unauthorized'))

    const projectInput = { archived: false, id: randomUUID(), name: 'New Project', owner_email: task.id }
    const response = await saveProject(projectInput)

    expect(response).toEqual({ error: expect.any(String) as string, success: false })
  })
})

describe('deleteProject', () => {
  afterEach(async () => {
    // Clean up all projects after each test
    await transactional(async tx => {
      await tx.query('DELETE FROM project')
    })
  })

  test('Delete an existing project', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Project to Delete', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    const response = await deleteProject(project.id)

    expect(response.success).toBe(true)

    // Verify the project was actually deleted
    const projects = await loadProjects()
    expect(projects.find(p => p.id === project.id)).toBeUndefined()
  })

  test('Delete non-existent project succeeds', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const nonExistentId = randomUUID()
    const response = await deleteProject(nonExistentId)

    expect(response.success).toBe(true)
  })

  test('Requires admin authentication', async () => {
    vi.mocked(getAuthenticatedUserSession).mockRejectedValue(new Error('Unauthorized'))

    const response = await deleteProject(randomUUID())

    expect(response).toEqual({ error: expect.any(String) as string, success: false })
  })
})
