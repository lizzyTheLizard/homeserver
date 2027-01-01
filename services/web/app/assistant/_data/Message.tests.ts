import { describe, expect, test } from 'vitest'
import { createChat, findMessages, saveMessages } from './Message'
import { nontransactional } from '@/app/shared/_external/db/access'
import type { Message } from './Message'

const messages: Message[] = [{ id: 'm1', parts: [{ text: 'Hello', type: 'text' }], role: 'user' }]

describe('Message', () => {
  test('a new chat is empty and keeps saved messages', async ({ task }) => {
    await nontransactional(async c => {
      const id = await createChat(c, task.id)
      expect(await findMessages(c, id, task.id)).toEqual([])

      await saveMessages(c, id, task.id, messages)
      expect(await findMessages(c, id, task.id)).toEqual(messages)
    })
  })

  test('a chat of another user is neither read nor changed', async ({ task }) => {
    await nontransactional(async c => {
      const id = await createChat(c, task.id)

      await saveMessages(c, id, 'other@test.com', messages)

      expect(await findMessages(c, id, 'other@test.com')).toBeUndefined()
      expect(await findMessages(c, id, task.id)).toEqual([])
    })
  })

  test('an unknown chat is not found', async ({ task }) => {
    await nontransactional(async c => {
      expect(await findMessages(c, 'unknown', task.id)).toBeUndefined()
    })
  })
})
