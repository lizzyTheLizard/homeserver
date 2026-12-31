import { describe, expect, test, vi } from 'vitest'
import { findChatMessages } from '../_chat/store'
import { createNewChat } from './server'
import { nontransactional } from '@/app/shared/_external/db/access'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

vi.mock('@/app/shared/auth/auth', () => ({ getAuthenticatedUserSession: vi.fn() }))

describe('createNewChat', () => {
  test('stores an empty chat for the signed-in user', async ({ task }) => {
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue({ applications: ['assistant'], email: task.id, name: 'A' })

    const id = await createNewChat()

    expect(await nontransactional(async c => findChatMessages(c, id, task.id))).toEqual([])
    expect(getAuthenticatedUserSession).toHaveBeenCalledWith('assistant')
  })

  test('is refused without the assistant application', async () => {
    vi.mocked(getAuthenticatedUserSession).mockRejectedValue(new Error('Unauthorized application'))

    await expect(createNewChat()).rejects.toThrow('Unauthorized application')
  })
})
