import { describe, expect, test, vi } from 'vitest'
import type { UserSession } from '@/app/shared/auth/session'
import { createDiscussion } from '../_data/Discussion'
import { createOrModifyTemplate } from '../_data/Template'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'
import { loadHistory } from './server'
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

// Mock AI
vi.mock('../_external/AiPort', () => ({
  aiPort: vi.fn().mockReturnValue({ text: 'Text', title: 'Title' }),
}))

describe('loadHistory', () => {
  test('Empty list', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)

    const result = await loadHistory()

    expect(result).toEqual([])
  })

  test('Existing Discussions', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)
    const templateInput = { id: randomUUID(), language: 'en', name: 'Template 1', text: 'A test template' }
    const input = {
      context: 'context',
      id: randomUUID(),
      parameters: {},
      template_id: templateInput.id,
      text: 'New text',
      title: 'New Title',
    }
    await transactional(async tx => {
      await createOrModifyTemplate(tx, task.id, templateInput)
      await createDiscussion(tx, task.id, input)
    })

    const result = await loadHistory()

    expect(result).toHaveLength(1)
    expect(result[0]).toEqual(expect.objectContaining(input))
  })

  test('Discussions from other users not loaded', async ({ task }) => {
    const user: UserSession = { applications: ['cash'], email: task.id, name: 'Test User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(user)
    const templateInput = { id: randomUUID(), language: 'en', name: 'Template 1', text: 'A test template' }
    const input = {
      context: 'context',
      id: randomUUID(),
      parameters: {},
      template_id: templateInput.id,
      text: 'New text',
      title: 'New Title',
    }
    await transactional(async tx => {
      await createOrModifyTemplate(tx, task.id, templateInput)
      await createDiscussion(tx, task.id, input)
    })

    const otherUser: UserSession = { applications: ['cash'], email: 'other-user-id', name: 'Other User' }
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue(otherUser)
    const result = await loadHistory()

    expect(result).toEqual([])
  })
})
