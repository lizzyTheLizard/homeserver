import { deleteFavorite, loadFavorites, saveFavorite } from './server'
import { describe, expect, test, vi } from 'vitest'
import type { UserSession } from '@/app/shared/auth/session'
import { createOrModifyFavorite } from '@/app/startpage/_data/Favorite'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { transactional } from '@/app/shared/_external/db/access'

vi.mock('@/app/shared/auth/auth', async () => {
  const actual = await vi.importActual('@/app/shared/auth/auth')
  return {
    ...actual,
    getAuthenticatedUserSession: vi.fn(),
  }
})

function makeInput(id = crypto.randomUUID()) {
  return { description: 'Source code', id, name: 'GitHub', position: 1, url: 'https://github.com' }
}

describe('loadFavorites', () => {
  test('returns empty list when no favorites', async ({ task }) => {
    const user: UserSession = { applications: ['startpage'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const result = await loadFavorites()

    expect(result).toEqual([])
  })

  test('returns favorites for authenticated user', async ({ task }) => {
    const user: UserSession = { applications: ['startpage'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    await transactional(async tx => createOrModifyFavorite(tx, task.id, makeInput()))

    const result = await loadFavorites()

    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ name: 'GitHub', owner_email: task.id, url: 'https://github.com' })
  })

  test('does not return other users favorites', async ({ task }) => {
    const user: UserSession = { applications: ['startpage'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    await transactional(async tx => createOrModifyFavorite(tx, `${task.id}_other`, { ...makeInput(), name: 'Other' }))

    const result = await loadFavorites()

    expect(result).toEqual([])
  })
})

describe('saveFavorite', () => {
  test('creates a new favorite', async ({ task }) => {
    const user: UserSession = { applications: ['startpage'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const input = makeInput()
    const result = await saveFavorite(input)

    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data).toMatchObject({ id: input.id, name: 'GitHub', owner_email: task.id, url: 'https://github.com' })
  })

  test('updates an existing favorite', async ({ task }) => {
    const user: UserSession = { applications: ['startpage'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const input = makeInput()
    await transactional(async tx => createOrModifyFavorite(tx, task.id, input))
    const result = await saveFavorite({ ...input, name: 'GitLab', url: 'https://gitlab.com' })

    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data).toMatchObject({ id: input.id, name: 'GitLab', url: 'https://gitlab.com' })
  })
})

describe('deleteFavorite', () => {
  test('deletes an existing favorite', async ({ task }) => {
    const user: UserSession = { applications: ['startpage'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const created = await transactional(async tx => createOrModifyFavorite(tx, task.id, makeInput()))
    const result = await deleteFavorite(created.id)

    expect(result.success).toBe(true)

    const favorites = await loadFavorites()
    expect(favorites).toHaveLength(0)
  })

  test('cannot delete another users favorite', async ({ task }) => {
    const user: UserSession = { applications: ['startpage'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const otherId = `${task.id}_other`
    const created = await transactional(async tx => createOrModifyFavorite(tx, otherId, makeInput()))
    await deleteFavorite(created.id)

    const result = await transactional(async tx => {
      const { findFavoritesByOwner } = await import('@/app/startpage/_data/Favorite')
      return findFavoritesByOwner(tx, otherId)
    })
    expect(result).toHaveLength(1)
  })
})
