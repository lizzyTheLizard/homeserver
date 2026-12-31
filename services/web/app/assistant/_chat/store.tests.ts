import { describe, expect, test } from 'vitest'
import { createChat, findChatMessages, saveChatMessages } from './store'
import { nontransactional } from '@/app/shared/_external/db/access'
import type { UIMessage } from 'ai'

const messages: UIMessage[] = [{ id: 'm1', parts: [{ text: 'Hello', type: 'text' }], role: 'user' }]

describe('chat store', () => {
  test('a new chat is empty and keeps saved messages', async ({ task }) => {
    await nontransactional(async c => {
      const id = await createChat(c, task.id)
      expect(await findChatMessages(c, id, task.id)).toEqual([])

      await saveChatMessages(c, id, task.id, messages)
      expect(await findChatMessages(c, id, task.id)).toEqual(messages)
    })
  })

  test('a chat of another user is neither read nor changed', async ({ task }) => {
    await nontransactional(async c => {
      const id = await createChat(c, task.id)

      await saveChatMessages(c, id, 'other@test.com', messages)

      expect(await findChatMessages(c, id, 'other@test.com')).toBeUndefined()
      expect(await findChatMessages(c, id, task.id)).toEqual([])
    })
  })

  test('an unknown chat is not found', async ({ task }) => {
    await nontransactional(async c => {
      expect(await findChatMessages(c, 'unknown', task.id)).toBeUndefined()
    })
  })
})
