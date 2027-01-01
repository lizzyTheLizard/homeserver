import { describe, expect, test } from 'vitest'
import { createChat, findMessages, findRecentChats, saveMessages } from './Message'
import { nontransactional } from '@/app/shared/_external/db/access'
import type { Queryable } from '@/app/shared/_external/db/access'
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

  test('recent chats are listed with a title, latest activity first', async ({ task }) => {
    await nontransactional(async c => {
      const older = await createChatWith(c, task.id, 'First question', 2)
      const newer = await createChatWith(c, task.id, `  Second\n\n question ${'x'.repeat(200)}`, 1)

      const chats = await findRecentChats(c, task.id)

      expect(chats.map(chat => chat.id)).toEqual([newer, older])
      expect(chats[0].title).toBe(`Second question ${'x'.repeat(200)}`.slice(0, 100))
      expect(chats[1].title).toBe('First question')
    })
  })

  test('chats without a user message and chats of others are not listed', async ({ task }) => {
    await nontransactional(async c => {
      await createChat(c, task.id)
      await createChatWith(c, `other-${task.id}`, 'Not yours', 0)

      expect(await findRecentChats(c, task.id)).toEqual([])
    })
  })

  test('a chat older than 30 days is not listed but kept', async ({ task }) => {
    await nontransactional(async c => {
      const recent = await createChatWith(c, task.id, 'Recent', 29)
      const old = await createChatWith(c, task.id, 'Old', 31)

      expect((await findRecentChats(c, task.id)).map(chat => chat.id)).toEqual([recent])
      expect(await findMessages(c, old, task.id)).toHaveLength(1)
    })
  })
})

async function createChatWith(client: Queryable, ownerEmail: string, text: string, daysAgo: number): Promise<string> {
  const id = await createChat(client, ownerEmail)
  await saveMessages(client, id, ownerEmail, [{ id: 'm1', parts: [{ text, type: 'text' }], role: 'user' }])
  await client.query(`UPDATE assistant_chat SET updated_at = NOW() - $2 * INTERVAL '1 day' WHERE id = $1`, [id, daysAgo])
  return id
}
