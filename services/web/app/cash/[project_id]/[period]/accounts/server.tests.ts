/* oxlint-disable typescript/no-explicit-any */
/* oxlint-disable typescript/no-unsafe-assignment */
import { createOrModifyAccount } from '@/app/cash/_data/Account';
import type { AccountInput } from '@/app/cash/_data/Account';
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { deleteAccount, loadAccounts, saveAccount } from './server'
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

describe('loadAccounts', () => {
  test('Empty accounts list', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)
    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    const result = await loadAccounts(project.id)

    expect(result).toEqual([])
  })

  test('Load accounts for project', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    const account1 = {
      archived: false,
      id: randomUUID(),
      name: 'Cash',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    const account2 = {
      archived: false,
      id: randomUUID(),
      name: 'Revenue',
      project_id: project.id,
      type: 'Income',
    } as AccountInput
    const account3 = {
      archived: false,
      id: randomUUID(),
      name: 'Bank',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    await transactional(async tx => {
      await createOrModifyProject(tx, project)
      await createOrModifyAccount(tx, task.id, account1)
      await createOrModifyAccount(tx, task.id, account2)
      await createOrModifyAccount(tx, task.id, account3)
    })

    const result = await loadAccounts(project.id)

    expect(result).toHaveLength(3)
    // Should be sorted by name
    expect(result.map(a => a.name)).toEqual(['Bank', 'Cash', 'Revenue'])
    expect(result[0]).toEqual(expect.objectContaining({ name: 'Bank', type: 'Asset' }))
    expect(result[1]).toEqual(expect.objectContaining({ name: 'Cash', type: 'Asset' }))
    expect(result[2]).toEqual(expect.objectContaining({ name: 'Revenue', type: 'Income' }))
  })

  test('Load accounts includes archived accounts', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    const account1 = {
      archived: false,
      id: randomUUID(),
      name: 'Active Account',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    const account2 = {
      archived: true,
      id: randomUUID(),
      name: 'Archived Account',
      project_id: project.id,
      type: 'Income',
    } as AccountInput
    await transactional(async tx => {
      await createOrModifyProject(tx, project)
      await createOrModifyAccount(tx, task.id, account1)
      await createOrModifyAccount(tx, task.id, account2)
    })

    const result = await loadAccounts(project.id)

    expect(result).toHaveLength(2)
    expect(result.find(a => a.name === 'Active Account')?.archived).toBe(false)
    expect(result.find(a => a.name === 'Archived Account')?.archived).toBe(true)
  })

  test('Non-existent project returns notFound', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)
    const projectId = randomUUID()

    await expect(loadAccounts(projectId)).rejects.toThrow()
  })

  test('Cannot load accounts for other user project', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: 'other-user-id' }
    await transactional(async tx => createOrModifyProject(tx, project))

    await expect(loadAccounts(project.id)).rejects.toThrow()
  })
})

describe('saveAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('Create new account', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    const accountInput = {
      archived: false,
      id: randomUUID(),
      name: 'New Account',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    const result = await saveAccount(accountInput)

    if (!result.success) throw new Error('Expected success response')
    expect(result.data).toEqual(expect.objectContaining(accountInput))
    expect(result.data.owner_email).toEqual(task.id)
  })

  test('Create account with all account types', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    const accountTypes = ['Asset', 'Liability', 'Equity', 'Income', 'Expense'] as const

    for (const type of accountTypes) {
      const accountInput = {
        archived: false,
        id: randomUUID(),
        name: `Test ${type}`,
        project_id: project.id,
        type,
      } as AccountInput
      const result = await saveAccount(accountInput)

      if (!result.success) throw new Error(`Expected success response for type ${type}`)
      expect(result.data.type).toEqual(type)
    }
  })

  test('Update existing account', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    const account = {
      archived: false,
      id: randomUUID(),
      name: 'Original Name',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    await transactional(async tx => {
      await createOrModifyProject(tx, project)
      await createOrModifyAccount(tx, task.id, account)
    })

    const updatedAccount = { ...account, archived: true, name: 'Updated Name', type: 'Expense' } as AccountInput
    const result = await saveAccount(updatedAccount)

    if (!result.success) throw new Error('Expected success response')
    expect(result.data).toEqual(expect.objectContaining(updatedAccount))
    expect(result.data.owner_email).toEqual(task.id)
  })

  test('Update account for other users fails', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    const account = {
      archived: false,
      id: randomUUID(),
      name: 'Original Name',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    await transactional(async tx => {
      await createOrModifyProject(tx, project)
      await createOrModifyAccount(tx, task.id, account)
    })

    const otherUser: UserSession = { ...user, email: 'other-user-id' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(otherUser)
    const updatedAccount = { ...account, name: 'Updated Name' }
    await expect(saveAccount(updatedAccount)).resolves.toEqual({ error: expect.any(String) as string, success: false })
  })

  test('Invalid Input', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    const accountInput = {
      archived: false,
      id: randomUUID(),
      name: 'Test Account',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    await expect(saveAccount({ ...accountInput, id: '' })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, id: 'invalid-uuid' })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, id: undefined as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, project_id: '' })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, project_id: 'invalid-uuid' })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, project_id: randomUUID() })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, project_id: undefined as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, name: '' })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, name: undefined as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, type: '' as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, type: 'InvalidType' as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, type: undefined as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, archived: 'yes' as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
    await expect(saveAccount({ ...accountInput, archived: 1 as any })).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
  })
})

describe('deleteAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('Delete existing account', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    const account = {
      archived: false,
      id: randomUUID(),
      name: 'Account to Delete',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    await transactional(async tx => {
      await createOrModifyProject(tx, project)
      await createOrModifyAccount(tx, task.id, account)
    })

    const result = await deleteAccount(account.id)

    if (!result.success) throw new Error('Expected success response')

    // Verify account is deleted
    const accounts = await loadAccounts(project.id)
    expect(accounts).toHaveLength(0)
  })

  test('Delete account for other users', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    const account = {
      archived: false,
      id: randomUUID(),
      name: 'Account to Delete',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    await transactional(async tx => {
      await createOrModifyProject(tx, project)
      await createOrModifyAccount(tx, task.id, account)
    })

    const otherUser: UserSession = { ...user, email: 'other-user-id' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(otherUser)
    const result = await deleteAccount(account.id)

    if (!result.success) throw new Error('Expected success response')

    // Verify account is not deleted
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)
    const accounts = await loadAccounts(project.id)
    expect(accounts).toHaveLength(1)
  })

  test('Delete non-existent account', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    const nonExistentAccount = {
      archived: false,
      id: randomUUID(),
      name: 'Does not exist',
      project_id: project.id,
      type: 'Asset',
    } as AccountInput
    await expect(deleteAccount(nonExistentAccount.id)).resolves.toEqual({ success: true })
  })

  test('Invalid input', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const project = { archived: false, id: randomUUID(), name: 'Test Project', owner_email: task.id }
    await transactional(async tx => createOrModifyProject(tx, project))

    await expect(deleteAccount('')).resolves.toEqual({ error: expect.any(String) as string, success: false })
    await expect(deleteAccount('invalid-uuid')).resolves.toEqual({
      error: expect.any(String) as string,
      success: false,
    })
  })
})
