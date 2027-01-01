import { describe, expect, test, vi } from 'vitest'
import { createChat, saveMessages } from '../_data/Message'
import type { Message } from '../_data/Message'
import { loadHistory } from './server'
import { nontransactional } from '@/app/shared/_external/db/access'
import { getAuthenticatedUserSession } from '@/app/shared/auth/auth'

vi.mock('@/app/shared/auth/auth', () => ({ getAuthenticatedUserSession: vi.fn() }))

const messages: Message[] = [{ id: 'm1', parts: [{ text: 'Hello', type: 'text' }], role: 'user' }]

describe('loadHistory', () => {
  test("lists only the signed-in user's chats", async ({ task }) => {
    vi.mocked(getAuthenticatedUserSession).mockResolvedValue({ applications: ['assistant'], email: task.id, name: 'A' })
    const own = await nontransactional(async c => {
      const id = await createChat(c, task.id)
      await saveMessages(c, id, task.id, messages)
      const other = await createChat(c, `other-${task.id}`)
      await saveMessages(c, other, `other-${task.id}`, messages)
      return id
    })

    const chats = await loadHistory()

    expect(chats.map(chat => [chat.id, chat.title])).toEqual([[own, 'Hello']])
    expect(getAuthenticatedUserSession).toHaveBeenCalledWith('assistant')
  })

  test('is refused without the assistant application', async () => {
    vi.mocked(getAuthenticatedUserSession).mockRejectedValue(new Error('Unauthorized application'))

    await expect(loadHistory()).rejects.toThrow('Unauthorized application')
  })
})
