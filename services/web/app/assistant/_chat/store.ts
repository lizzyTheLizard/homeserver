import { generateId } from 'ai'
import type { UIMessage } from 'ai'
import type { Queryable } from '@/app/shared/_external/db/access'
import { logEvent } from '@/app/shared/_data/Event'

export async function createChat(client: Queryable, ownerEmail: string): Promise<string> {
  const id = generateId()
  await client.query('INSERT INTO assistant_chat (id, owner_email, messages) VALUES ($1, $2, $3)', [id, ownerEmail, '[]'])
  await logEvent(client, 'INFO', `Assistant chat ${id} created by ${ownerEmail}`)
  return id
}

/** Returns the messages of the chat, or undefined when it does not exist or belongs to somebody else. */
export async function findChatMessages(client: Queryable, id: string, ownerEmail: string): Promise<UIMessage[] | undefined> {
  const result = await client.query<{ messages: UIMessage[] }>('SELECT messages FROM assistant_chat WHERE id = $1 AND owner_email = $2', [id, ownerEmail])
  return result.rows.at(0)?.messages
}

export async function saveChatMessages(client: Queryable, id: string, ownerEmail: string, messages: UIMessage[]): Promise<void> {
  const params = [id, ownerEmail, JSON.stringify(messages)]
  await client.query('UPDATE assistant_chat SET messages = $3, updated_at = NOW() WHERE id = $1 AND owner_email = $2', params)
}
